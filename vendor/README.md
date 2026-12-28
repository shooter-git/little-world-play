# Browser libraries

These files are served locally so an installed game can run offline. The build preserves the paths in this directory. This guide stays in the repository.

| Library | Purpose | License |
| --- | --- | --- |
| Three.js, GLTFLoader, BufferGeometryUtils, SkeletonUtils | Rendering, model loading and animation | [MIT](THREE-LICENSE.txt) |
| meshoptimizer decoder | Decompress streamed geometry in the browser | [MIT](MESHOPT-LICENSE.txt) |

When updating Three.js, update its utilities together. Preserve relative imports, the decoder interface and the license notices. Run the [build and tests](../CONTRIBUTING.md#build-and-test) and check a fresh load and an offline restart.
