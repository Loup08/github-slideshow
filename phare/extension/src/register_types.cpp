#include "ozz_foule.h"
#include <gdextension_interface.h>
#include <godot_cpp/godot.hpp>

using namespace godot;

static void debut(ModuleInitializationLevel n) {
	if (n == MODULE_INITIALIZATION_LEVEL_SCENE) {
		GDREGISTER_CLASS(OzzFoule);
	}
}
static void fin(ModuleInitializationLevel) {}

extern "C" GDExtensionBool GDE_EXPORT ozz_foule_init(GDExtensionInterfaceGetProcAddress p, GDExtensionClassLibraryPtr l, GDExtensionInitialization *r) {
	GDExtensionBinding::InitObject o(p, l, r);
	o.register_initializer(debut);
	o.register_terminator(fin);
	o.set_minimum_library_initialization_level(MODULE_INITIALIZATION_LEVEL_SCENE);
	return o.init();
}
