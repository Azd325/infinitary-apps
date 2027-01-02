/** Has git, a shell and BusyBox's nc, which the checks run inside. Pinned, so a run tests the driver alone. */
export const IMAGE =
  "docker.io/alpine/git@sha256:9715cfe170c5ace9f686bf65e325bca30296b8ad7ba20a910e4db2df17a224d5";
/** Small, with a user of its own that is not root (memcached). Pinned, as the kit's own image is. */
export const OWN_USER_IMAGE =
  "docker.io/library/memcached@sha256:6cddaa7796e9322de7ca2778b48ed7878c51b6514acaa68773f3282a75c76f32";
