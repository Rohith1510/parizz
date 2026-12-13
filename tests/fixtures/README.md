# Test media

`flower.mp4` is MDN's CC0 example clip, downloaded from https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4. It is used only for local parser and browser preview tests. It is not a community post, seller video or public production fixture.

Video conversion tests create temporary MOV, WebM, AVI, MKV and HEVC derivatives, plus generated tone/colour samples, and remove them afterward. Picker tests may rename the original bytes to check file classification; actual codec conversion is verified separately with genuine encoded inputs.
