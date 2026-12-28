# Moteur Godot web allégé (sans les modules inutiles au jeu)
source "$EMSDK/emsdk_env.sh"; cd "$GODOT_SRC" # emsdk 4.0.20 et sources de Godot 4.7.2-stable
OFF=""; for m in astcenc basis_universal bcdec betsy bmp camera csg cvtt dds enet etcpak fbx glslang godot_physics_2d godot_physics_3d gridmap hdr interactive_music jsonrpc ktx lightmapper_rd mbedtls mobile_vr mono mp3 msdfgen multiplayer navigation_2d objectdb_profiler openxr raycast text_server_adv tga theora tinyexr upnp vhacd webrtc websocket webxr xatlas_unwrap; do OFF="$OFF module_${m}_enabled=no"; done
nice -n 15 scons -j4 platform=web target=template_release threads=no dlink_enabled=yes production=yes lto=${LTO:-none} optimize=size scu_build=yes module_text_server_fb_enabled=yes $OFF progress=no
