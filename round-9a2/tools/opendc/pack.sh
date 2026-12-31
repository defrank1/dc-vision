#!/bin/sh
# City data into the map's folder: pack.sh CITY_DIR DUPONT_WORK PLACES_WORK
H=$(cd "$(dirname "$0")" && pwd); python3 -I "$H/city_pack.py" "$1" "$1/detail" "$2" "$3" "$H/../../../round-9a/preview/tiles" && rm -rf "$H/../../src/street/detail/sq" && cp -r "$1/detail/." "$H/../../src/street/detail/"
