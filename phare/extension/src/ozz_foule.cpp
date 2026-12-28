#include "ozz_foule.h"

#include <godot_cpp/core/class_db.hpp>
#include <godot_cpp/variant/utility_functions.hpp>

#include <cmath>
#include <cstring>

#include "ozz/animation/runtime/blending_job.h"
#include "ozz/animation/runtime/local_to_model_job.h"
#include "ozz/animation/runtime/skeleton_utils.h"
#include "ozz/base/io/archive.h"
#include "ozz/base/io/stream.h"
#include "ozz/base/maths/math_ex.h"

using namespace godot;
namespace om = ozz::math;

template <typename T>
static bool lire_archive(const PackedByteArray &data, T &objet) {
	ozz::io::MemoryStream flux;
	flux.Write(data.ptr(), data.size());
	flux.Seek(0, ozz::io::Stream::kSet);
	ozz::io::IArchive archive(&flux);
	if (!archive.TestTag<T>()) {
		return false;
	}
	archive >> objet;
	return true;
}

bool OzzFoule::charger_squelette(const PackedByteArray &data) {
	return lire_archive(data, squelette);
}

int OzzFoule::ajouter_clip(const PackedByteArray &data) {
	auto a = ozz::make_unique<ozz::animation::Animation>();
	if (!lire_archive(data, *a) || a->num_tracks() != squelette.num_joints()) {
		return -1;
	}
	clips.push_back(std::move(a));
	return int(clips.size()) - 1;
}

double OzzFoule::duree(int clip) const {
	return clip >= 0 && clip < int(clips.size()) ? clips[clip]->duration() : 0.0;
}

PackedStringArray OzzFoule::noms_os() const {
	PackedStringArray r;
	for (const char *n : squelette.joint_names()) {
		r.push_back(String(n));
	}
	return r;
}

static om::Float4x4 vers_ozz(const Transform3D &t) {
	const Basis &b = t.basis;
	return { { om::simd_float4::Load(b.rows[0].x, b.rows[1].x, b.rows[2].x, 0.f),
			om::simd_float4::Load(b.rows[0].y, b.rows[1].y, b.rows[2].y, 0.f),
			om::simd_float4::Load(b.rows[0].z, b.rows[1].z, b.rows[2].z, 0.f),
			om::simd_float4::Load(t.origin.x, t.origin.y, t.origin.z, 1.f) } };
}

void OzzFoule::preparer(int places, const PackedInt32Array &os, const TypedArray<Transform3D> &inv, int os_pivot) {
	const int soa = squelette.num_soa_joints(), n = squelette.num_joints();
	for (auto &l : locaux) {
		l.resize(soa);
	}
	melange.resize(soa);
	os_peau.clear();
	inverses.clear();
	for (int i = 0; i < os.size(); i++) {
		os_peau.push_back(os[i]);
		inverses.push_back(vers_ozz(inv[i]));
	}
	pivot = os_pivot;
	// Le haut du corps : le pivot et tous ses descendants.
	ozz::vector<float> h(soa * 4, 0.f);
	for (int j = 0; j < n; j++) {
		for (int p = j; p >= 0; p = squelette.joint_parents()[p]) {
			if (p == pivot) {
				h[j] = 1.f;
				break;
			}
		}
	}
	masque_haut.resize(soa);
	masque_bas.resize(soa);
	for (int s = 0; s < soa; s++) {
		masque_haut[s] = om::simd_float4::LoadPtrU(&h[s * 4]);
		masque_bas[s] = om::simd_float4::one() - masque_haut[s];
	}
	acteurs.clear();
	for (int i = 0; i < places; i++) {
		auto a = ozz::make_unique<Acteur>();
		a->modele.resize(n, om::Float4x4::identity());
		acteurs.push_back(std::move(a));
	}
	const int l = int(os_peau.size()) * 3;
	octets.resize(int64_t(l) * places * 16);
	octets.fill(0);
	image = Image::create_from_data(l, places, false, Image::FORMAT_RGBAF, octets);
	texture = ImageTexture::create_from_image(image);
}

int OzzFoule::ajouter() {
	for (size_t i = 0; i < acteurs.size(); i++) {
		Acteur &a = *acteurs[i];
		if (!a.actif) {
			a.actif = true;
			a.base = a.avant = a.haut = Lecture();
			a.fondu = a.duree_fondu = a.cible_haut = a.visee = a.torsion = a.cumul = 0.f;
			a.pas = 1;
			a.tete = a.epaule = a.main = -1;
			for (auto &c : a.ctx) {
				if (!c) {
					c = ozz::make_unique<ozz::animation::SamplingJob::Context>(squelette.num_joints());
				} else {
					c->Invalidate();
				}
			}
			return int(i);
		}
	}
	return -1;
}

#define ACTEUR(i, retour)                                                  \
	if (i < 0 || i >= int(acteurs.size()) || !acteurs[i]->actif) \
		return retour;                                                     \
	Acteur &a = *acteurs[i];

void OzzFoule::retirer(int i) {
	ACTEUR(i, )
	a.actif = false;
}

void OzzFoule::jouer(int i, int clip, double fondu, bool boucle, double vitesse) {
	ACTEUR(i, )
	if (clip < 0 || clip >= int(clips.size())) {
		return;
	}
	if (a.base.clip == clip && boucle && a.base.boucle) {
		a.base.vitesse = vitesse;
		return;
	}
	if (a.base.clip >= 0 && fondu > 0.0) {
		a.avant = a.base;
		std::swap(a.ctx[0], a.ctx[1]);
		a.fondu = a.duree_fondu = fondu;
	} else {
		a.duree_fondu = a.fondu = 0.f;
	}
	a.base.clip = clip;
	a.base.temps = 0.f;
	a.base.boucle = boucle;
	a.base.vitesse = vitesse;
	a.cumul = 1.f; // force un calcul dès la prochaine image
}

void OzzFoule::jouer_haut(int i, int clip, bool boucle, double vitesse) {
	ACTEUR(i, )
	if (clip < 0 || clip >= int(clips.size())) {
		return;
	}
	if (!(a.haut.clip == clip && boucle && a.haut.boucle)) {
		a.haut.temps = 0.f;
	}
	a.haut.clip = clip;
	a.haut.boucle = boucle;
	a.haut.vitesse = vitesse;
	a.cible_haut = 1.f;
}

void OzzFoule::arreter_haut(int i) {
	ACTEUR(i, )
	a.cible_haut = 0.f;
}

void OzzFoule::viser(int i, double tangage, double torsion) {
	ACTEUR(i, )
	a.visee = tangage;
	a.torsion = torsion;
}

void OzzFoule::regarder(int i, int tete, double tangage) {
	ACTEUR(i, )
	a.tete = tete;
	a.regard = tangage;
}

void OzzFoule::pointer(int i, int epaule, int main, double tangage) {
	ACTEUR(i, )
	a.epaule = epaule;
	a.main = main;
	a.pointe = tangage;
}

void OzzFoule::regler_pas(int i, int pas) {
	ACTEUR(i, )
	a.pas = pas < 1 ? 1 : pas;
}

bool OzzFoule::fini(int i) const {
	ACTEUR(i, true)
	return a.base.clip < 0 || (!a.base.boucle && a.base.temps >= clips[a.base.clip]->duration());
}

double OzzFoule::temps(int i) const {
	ACTEUR(i, 0.0)
	return a.base.temps;
}

Transform3D OzzFoule::os(int i, int joint) const {
	Transform3D t;
	ACTEUR(i, t)
	if (joint < 0 || joint >= int(a.modele.size())) {
		return t;
	}
	float m[16];
	for (int c = 0; c < 4; c++) {
		om::StorePtrU(a.modele[joint].cols[c], m + c * 4);
	}
	t.basis = Basis(Vector3(m[0], m[1], m[2]), Vector3(m[4], m[5], m[6]), Vector3(m[8], m[9], m[10]));
	t.origin = Vector3(m[12], m[13], m[14]);
	return t;
}

bool OzzFoule::lire(Lecture &l, ozz::animation::SamplingJob::Context *ctx, ozz::vector<om::SoaTransform> &sortie) {
	if (l.clip < 0) {
		return false;
	}
	ozz::animation::SamplingJob s;
	s.animation = clips[l.clip].get();
	s.context = ctx;
	s.ratio = l.temps / clips[l.clip]->duration();
	s.output = ozz::make_span(sortie);
	return s.Run();
}

static void defiler(float dt, float duree, float &temps, float vitesse, bool boucle) {
	temps += dt * vitesse;
	if (boucle) {
		temps = std::fmod(temps, duree);
		if (temps < 0.f) {
			temps += duree;
		}
	} else {
		temps = temps < 0.f ? 0.f : (temps > duree ? duree : temps);
	}
}

void OzzFoule::calculer(Acteur &a, int rang) {
	if (!lire(a.base, a.ctx[0].get(), locaux[0])) {
		return;
	}
	ozz::animation::BlendingJob::Layer couches[3];
	int n = 1;
	const float f = a.duree_fondu > 0.f ? a.fondu / a.duree_fondu : 0.f;
	const bool haut = a.haut.poids > 0.01f && lire(a.haut, a.ctx[2].get(), locaux[2]);
	couches[0].transform = ozz::make_span(locaux[0]);
	couches[0].weight = 1.f - f;
	if (f > 0.f && lire(a.avant, a.ctx[1].get(), locaux[1])) {
		couches[1].transform = ozz::make_span(locaux[1]);
		couches[1].weight = f;
		n = 2;
	}
	const ozz::vector<om::SoaTransform> *source = &locaux[0];
	if (n > 1 || haut) {
		ozz::vector<om::SimdFloat4> reste;
		if (haut) {
			reste.resize(masque_haut.size());
			const om::SimdFloat4 p = om::simd_float4::Load1(a.haut.poids);
			for (size_t s = 0; s < reste.size(); s++) {
				reste[s] = om::simd_float4::one() - masque_haut[s] * p;
			}
			for (int c = 0; c < n; c++) {
				couches[c].joint_weights = ozz::make_span(reste);
			}
			couches[n].transform = ozz::make_span(locaux[2]);
			couches[n].weight = a.haut.poids;
			couches[n].joint_weights = ozz::make_span(masque_haut);
			n++;
		}
		ozz::animation::BlendingJob b;
		b.threshold = 0.1f;
		b.layers = ozz::span<const ozz::animation::BlendingJob::Layer>(couches, size_t(n));
		b.rest_pose = squelette.joint_rest_poses();
		b.output = ozz::make_span(melange);
		if (!b.Run()) {
			return;
		}
		source = &melange;
	}
	ozz::animation::LocalToModelJob l;
	l.skeleton = &squelette;
	l.input = ozz::make_span(*source);
	l.output = ozz::make_span(a.modele);
	if (!l.Run()) {
		return;
	}
	if (pivot >= 0 && (std::fabs(a.visee) > 0.001f || std::fabs(a.torsion) > 0.001f)) {
		const om::SimdFloat4 o = a.modele[pivot].cols[3];
		const om::Float4x4 r = om::Float4x4::Translation(o) *
				om::Float4x4::FromAxisAngle(om::simd_float4::y_axis(), om::simd_float4::Load1(a.torsion)) *
				om::Float4x4::FromAxisAngle(om::simd_float4::x_axis(), om::simd_float4::Load1(a.visee)) *
				om::Float4x4::Translation(om::simd_float4::zero() - om::SetW(o, om::simd_float4::zero()));
		ozz::animation::IterateJointsDF(squelette, [&](int j, int) { a.modele[j] = r * a.modele[j]; }, pivot);
	}
	if (a.tete >= 0 && a.haut.poids > 0.01f) {
		// La tête compense la torsion du buste : elle garde les yeux sur la cible.
		float z[4];
		om::StorePtrU(a.modele[a.tete].cols[2], z);
		const om::SimdFloat4 o = a.modele[a.tete].cols[3];
		const om::Float4x4 r = om::Float4x4::Translation(o) *
				om::Float4x4::FromAxisAngle(om::simd_float4::x_axis(), om::simd_float4::Load1(a.regard * a.haut.poids)) *
				om::Float4x4::FromAxisAngle(om::simd_float4::y_axis(), om::simd_float4::Load1(-std::atan2(z[0], z[2]) * a.haut.poids)) *
				om::Float4x4::Translation(om::simd_float4::zero() - om::SetW(o, om::simd_float4::zero()));
		ozz::animation::IterateJointsDF(squelette, [&](int j, int) { a.modele[j] = r * a.modele[j]; }, a.tete);
	}
	if (a.epaule >= 0 && a.main >= 0 && a.haut.poids > 0.01f) {
		// Le bras se tend vers la cible (passes 0 et 1), puis le poignet redresse l'arme (passes 2 et 3).
		const int poignet = squelette.joint_parents()[a.main];
		for (int passe = 0; passe < 4; passe++) {
			const int os_tourne = passe < 2 ? a.epaule : poignet;
			float z[4], p[4], q[4];
			om::StorePtrU(a.modele[a.main].cols[2], z);
			if (passe < 2) {
				om::StorePtrU(a.modele[a.epaule].cols[3], p);
				om::StorePtrU(a.modele[a.main].cols[3], q);
				for (int k = 0; k < 3; k++) {
					z[k] = q[k] - p[k];
				}
			}
			const float cap = passe < 2 ? -0.5f : 0.f, bas = passe < 2 ? a.pointe * 0.9f - 0.18f : a.pointe;
			const float angle = passe % 2 == 0 ? cap - std::atan2(z[0], z[2]) : std::atan2(z[1], std::hypot(z[0], z[2])) - bas;
			const om::SimdFloat4 o = a.modele[os_tourne].cols[3];
			const om::Float4x4 r = om::Float4x4::Translation(o) *
					om::Float4x4::FromAxisAngle(passe % 2 == 0 ? om::simd_float4::y_axis() : om::simd_float4::x_axis(), om::simd_float4::Load1(angle * a.haut.poids)) *
					om::Float4x4::Translation(om::simd_float4::zero() - om::SetW(o, om::simd_float4::zero()));
			ozz::animation::IterateJointsDF(squelette, [&](int j, int) { a.modele[j] = r * a.modele[j]; }, os_tourne);
		}
	}
	const int nb = int(os_peau.size());
	float *dst = reinterpret_cast<float *>(octets.ptrw()) + size_t(rang) * nb * 12;
	for (int k = 0; k < nb; k++) {
		const om::Float4x4 t = om::Transpose(a.modele[os_peau[k]] * inverses[k]);
		om::StorePtrU(t.cols[0], dst + k * 12);
		om::StorePtrU(t.cols[1], dst + k * 12 + 4);
		om::StorePtrU(t.cols[2], dst + k * 12 + 8);
	}
}

void OzzFoule::avancer(double pdt) {
	const float dt = float(pdt);
	image_n++;
	dernier_calcul = 0;
	for (size_t i = 0; i < acteurs.size(); i++) {
		Acteur &a = *acteurs[i];
		if (!a.actif || a.base.clip < 0) {
			continue;
		}
		defiler(dt, clips[a.base.clip]->duration(), a.base.temps, a.base.vitesse, a.base.boucle);
		if (a.fondu > 0.f) {
			a.fondu = a.fondu > dt ? a.fondu - dt : 0.f;
			defiler(dt, clips[a.avant.clip]->duration(), a.avant.temps, a.avant.vitesse, a.avant.boucle);
		}
		if (a.haut.clip >= 0) {
			defiler(dt, clips[a.haut.clip]->duration(), a.haut.temps, a.haut.vitesse, a.haut.boucle);
			const float d = dt * a.vitesse_haut;
			a.haut.poids = a.haut.poids < a.cible_haut ? std::fmin(a.cible_haut, a.haut.poids + d) : std::fmax(a.cible_haut, a.haut.poids - d);
		}
		// Les lointains ne sont recalculés qu'une image sur `pas`.
		if (a.pas > 1 && a.cumul == 0.f && (image_n + i) % a.pas != 0) {
			continue;
		}
		a.cumul = 0.f;
		calculer(a, int(i));
		dernier_calcul++;
	}
	if (dernier_calcul > 0) {
		image->set_data(image->get_width(), image->get_height(), false, Image::FORMAT_RGBAF, octets);
		texture->update(image);
	}
}

void OzzFoule::_bind_methods() {
	ClassDB::bind_method(D_METHOD("charger_squelette", "data"), &OzzFoule::charger_squelette);
	ClassDB::bind_method(D_METHOD("ajouter_clip", "data"), &OzzFoule::ajouter_clip);
	ClassDB::bind_method(D_METHOD("duree", "clip"), &OzzFoule::duree);
	ClassDB::bind_method(D_METHOD("noms_os"), &OzzFoule::noms_os);
	ClassDB::bind_method(D_METHOD("preparer", "places", "os", "inverses", "os_pivot"), &OzzFoule::preparer);
	ClassDB::bind_method(D_METHOD("ajouter"), &OzzFoule::ajouter);
	ClassDB::bind_method(D_METHOD("retirer", "i"), &OzzFoule::retirer);
	ClassDB::bind_method(D_METHOD("jouer", "i", "clip", "fondu", "boucle", "vitesse"), &OzzFoule::jouer, DEFVAL(0.2), DEFVAL(true), DEFVAL(1.0));
	ClassDB::bind_method(D_METHOD("jouer_haut", "i", "clip", "boucle", "vitesse"), &OzzFoule::jouer_haut, DEFVAL(true), DEFVAL(1.0));
	ClassDB::bind_method(D_METHOD("arreter_haut", "i"), &OzzFoule::arreter_haut);
	ClassDB::bind_method(D_METHOD("viser", "i", "tangage", "torsion"), &OzzFoule::viser);
	ClassDB::bind_method(D_METHOD("regarder", "i", "tete", "tangage"), &OzzFoule::regarder);
	ClassDB::bind_method(D_METHOD("pointer", "i", "epaule", "main", "tangage"), &OzzFoule::pointer);
	ClassDB::bind_method(D_METHOD("regler_pas", "i", "pas"), &OzzFoule::regler_pas);
	ClassDB::bind_method(D_METHOD("fini", "i"), &OzzFoule::fini);
	ClassDB::bind_method(D_METHOD("temps", "i"), &OzzFoule::temps);
	ClassDB::bind_method(D_METHOD("os", "i", "joint"), &OzzFoule::os);
	ClassDB::bind_method(D_METHOD("avancer", "dt"), &OzzFoule::avancer);
	ClassDB::bind_method(D_METHOD("nb_calcules"), &OzzFoule::nb_calcules);
	ClassDB::bind_method(D_METHOD("get_texture"), &OzzFoule::get_texture);
}
