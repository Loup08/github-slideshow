#pragma once
// Pont entre ozz-animation et Godot : anime une foule entière et écrit les matrices dans une image lue par le nuanceur.
#include <godot_cpp/classes/image.hpp>
#include <godot_cpp/classes/image_texture.hpp>
#include <godot_cpp/classes/ref_counted.hpp>
#include <godot_cpp/variant/packed_byte_array.hpp>
#include <godot_cpp/variant/packed_string_array.hpp>
#include <godot_cpp/variant/transform3d.hpp>
#include <godot_cpp/variant/typed_array.hpp>

#include "ozz/animation/runtime/animation.h"
#include "ozz/animation/runtime/sampling_job.h"
#include "ozz/animation/runtime/skeleton.h"
#include "ozz/base/containers/vector.h"
#include "ozz/base/maths/simd_math.h"
#include "ozz/base/maths/soa_transform.h"
#include "ozz/base/memory/unique_ptr.h"

namespace godot {

class OzzFoule : public RefCounted {
	GDCLASS(OzzFoule, RefCounted)

	struct Lecture {
		int clip = -1;
		float temps = 0.f, vitesse = 1.f, poids = 0.f;
		bool boucle = true;
	};
	struct Acteur {
		bool actif = false;
		Lecture base, avant; // clip courant et clip qui s'efface
		Lecture haut; // couche du haut du corps
		float fondu = 0.f, duree_fondu = 0.f, cible_haut = 0.f, vitesse_haut = 6.f;
		float visee = 0.f, torsion = 0.f, cumul = 0.f, regard = 0.f;
		int tete = -1; // os qui reste tourné vers l'avant
		int epaule = -1, main = -1; // bras qui tend l'arme vers la cible
		float pointe = 0.f;
		int pas = 1;
		ozz::unique_ptr<ozz::animation::SamplingJob::Context> ctx[3];
		ozz::vector<ozz::math::Float4x4> modele;
	};

	ozz::animation::Skeleton squelette;
	ozz::vector<ozz::unique_ptr<ozz::animation::Animation>> clips;
	ozz::vector<ozz::unique_ptr<Acteur>> acteurs;
	ozz::vector<ozz::math::SoaTransform> locaux[3], melange;
	ozz::vector<ozz::math::SimdFloat4> masque_haut, masque_bas;
	ozz::vector<ozz::math::Float4x4> inverses;
	ozz::vector<int> os_peau; // indices ozz, dans l'ordre utilisé par le maillage
	int pivot = -1;
	uint32_t image_n = 0;
	int dernier_calcul = 0;
	PackedByteArray octets;
	Ref<Image> image;
	Ref<ImageTexture> texture;

	bool lire(Lecture &l, ozz::animation::SamplingJob::Context *ctx, ozz::vector<ozz::math::SoaTransform> &sortie);
	void calculer(Acteur &a, int rang);

protected:
	static void _bind_methods();

public:
	bool charger_squelette(const PackedByteArray &data);
	int ajouter_clip(const PackedByteArray &data);
	double duree(int clip) const;
	PackedStringArray noms_os() const;
	void preparer(int places, const PackedInt32Array &os, const TypedArray<Transform3D> &inverses_liaison, int os_pivot);
	int ajouter();
	void retirer(int i);
	void jouer(int i, int clip, double fondu, bool boucle, double vitesse);
	void jouer_haut(int i, int clip, bool boucle, double vitesse);
	void arreter_haut(int i);
	void viser(int i, double tangage, double torsion);
	void regarder(int i, int tete, double tangage);
	void pointer(int i, int epaule, int main, double tangage);
	void regler_pas(int i, int pas);
	bool fini(int i) const;
	double temps(int i) const;
	Transform3D os(int i, int joint) const;
	void avancer(double dt);
	int nb_calcules() const { return dernier_calcul; }
	Ref<ImageTexture> get_texture() const { return texture; }
};

} // namespace godot
