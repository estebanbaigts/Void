import noise from './chunks/noise.glsl?raw';
import common from './chunks/common.glsl?raw';
import env from './chunks/env.glsl?raw';

import blobVert from './blob.vert?raw';
import blobFrag from './blob.frag?raw';
import ringVert from './ring.vert?raw';
import ringFrag from './ring.frag?raw';
import particlesVert from './particles.vert?raw';
import particlesFrag from './particles.frag?raw';
import postVert from './post.vert?raw';
import postFrag from './post.frag?raw';

/**
 * Tiny shader pre-processor: resolves `#include <name>` against our own
 * chunk library (and leaves Three.js chunks untouched if a name is unknown).
 */
const chunks: Record<string, string> = { noise, common, env };

function resolve(src: string, seen = new Set<string>()): string {
  return src.replace(/^[ \t]*#include\s+<(\w+)>/gm, (match, name: string) => {
    if (!(name in chunks)) return match;
    if (seen.has(name)) return '';
    seen.add(name);
    return resolve(chunks[name], seen);
  });
}

// Resolved before Three.js sees the source, so our `common` never collides with its chunk.
const build = (src: string) => resolve(src);

export const shaders = {
  blob: { vertex: build(blobVert), fragment: build(blobFrag) },
  ring: { vertex: build(ringVert), fragment: build(ringFrag) },
  particles: { vertex: build(particlesVert), fragment: build(particlesFrag) },
  post: { vertex: build(postVert), fragment: build(postFrag) },
};
