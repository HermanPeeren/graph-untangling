# graph-untangling

Drawing a directed graph — boxes and right-angled arrows — with as few crossings as possible.

`untangle.mjs` is a small JavaScript library without dependencies and without a DOM. It was written
for the article *Untangling a graph: drawing workflows with as few crossings as possible*, and for
the graphical workflow editor of Joomla (com_workflow), which uses a copy of it to arrange the
stages of a workflow and to route its transitions.

![The documentation workflow with at most three stages a row: no crossings](workflow-rows-3.svg)

## Try it in Joomla

**[Open the workflow editor in Joomla Playground](https://hermanpeeren.github.io/joomla-playground-extensions/?blueprint-url=https://raw.githubusercontent.com/HermanPeeren/graph-untangling/main/playground/blueprint.json)**:
Joomla running in your browser, nothing to install. It opens the *Documentation Contributions Workflow*
in the graphical workflow editor, with its stages where the editor puts them now, tangled. Choose
*Maximum Stages Per Row* and click **Arrange Stages**; drag a stage, and the lines follow. The same workflow
*never arranged* (Content: Workflows) has no stage positions yet: the editor arranges it when you open it.
The *Blog Workflow*, as Joomla's Blog Sample Data creates it (9 stages with a short description each,
12 transitions), is never arranged too: try it with 3, 4, 5 or 6 stages per row.
The playground is thrown away when you close the tab.

The [blueprint](playground/blueprint.json) installs Joomla 6.2, unpacks
[workflow-graph.zip](playground/workflow-graph.zip) over it (the files of the workflow editor that use this
library, from the `feature/workflow-graph-layout` branch of joomla-cms), turns on workflows for articles and
adds the three workflows. [make-overlay.py](playground/make-overlay.py) makes the zip from a checkout of that branch,
and gives the zip's URL in the blueprint a version (`?v=` and the start of its SHA-256), so no cache hands out an older zip.
[pr-test.json](playground/pr-test.json) adds only the workflows, for testing the pull request with the
playground's `?pr=`.

## What it does

- **How many crossings are necessary?** `crossingNumber(graph)`: a lower bound from Euler's formula,
  a planarity test (Demoucron–Malgrange–Pertuiset, per biconnected block), and for small graphs the
  exact crossing number.
- **Layers.** `layeredLayout(graph)`: Sugiyama-style placement: cycles broken, layers, and an order
  within the layers with as few crossings as possible (exact for small layers).
- **Lines.** `routeEdges(rects, edges)`: right-angled routing. Each line gets its own sides, its own
  point on the box and its own lane, so no two lines coincide; labels are placed where they cover no
  box, no other label and no other line, and no line runs right beside them.
- **Polishing.** `improveLayout(...)` (one column) and `gridLayout(...)` (at most *n* stages a row):
  a search until the drawing reaches the crossing number, with no label covered or touched by a line
  and arrows in the reading direction. In the grid, without such a drawing after three runs, up to six
  more follow.
- **Everything together.** `layoutGraph(graph, opts)`; with `opts.rtl` the result is mirrored for a
  right-to-left language.
- **A picture.** `renderSvg(graph, positions, routes)`.

A graph is plain data:

```js
{ nodes: [{ id, width, height, label? }], edges: [{ id, source, target, title? }] }
```

## The demo

```sh
node demo.mjs
```

Node 18 or later. The demo checks the crossing numbers of K4 to K6, K3,3, K3,4, the cube and the
Petersen graph, and lays out the *Documentation Contributions Workflow* (7 stages, 10 transitions):
as the editor draws it now, in one column, and with at most 2, 3 or 4 stages a row. It writes the
drawings as `workflow-*.svg`. It also lays out the *Blog Workflow* of Joomla's Blog Sample Data (9 stages,
12 transitions, one of them from *From Any*) as the editor arranges it, with at most 2 to 6 stages a row,
as `blog-rows-*.svg`.

| Drawing | |
|---|---|
| The editor now | [workflow-now.svg](workflow-now.svg) |
| One column | [workflow-untangled.svg](workflow-untangled.svg) |
| At most 2 stages a row | [workflow-rows-2.svg](workflow-rows-2.svg) |
| At most 3 stages a row | [workflow-rows-3.svg](workflow-rows-3.svg) |
| At most 4 stages a row | [workflow-rows-4.svg](workflow-rows-4.svg) |
| Right to left, in Arabic | [workflow-rows-3-rtl.svg](workflow-rows-3-rtl.svg) |
| Blog Workflow, at most 2 stages a row | [blog-rows-2.svg](blog-rows-2.svg) |
| Blog Workflow, at most 3 stages a row | [blog-rows-3.svg](blog-rows-3.svg) |
| Blog Workflow, at most 4 stages a row | [blog-rows-4.svg](blog-rows-4.svg) |
| Blog Workflow, at most 5 stages a row | [blog-rows-5.svg](blog-rows-5.svg) |
| Blog Workflow, at most 6 stages a row | [blog-rows-6.svg](blog-rows-6.svg) |

The PNG files are the same drawings as images. [article/](article) holds the formulas of the article
as pictures, for publications that cannot typeset them.

## Further reading

- Demoucron, Malgrange, Pertuiset (1964): the planarity test by path addition. *Revue Française de
  Recherche Opérationnelle* 8; explained in [a note by A. Kohnert](https://www.mathe2.uni-bayreuth.de/EWS/demoucron.pdf).
- Sugiyama, Tagawa, Toda (1981): *Methods for visual understanding of hierarchical system structures*.
  [doi:10.1109/TSMC.1981.4308636](https://doi.org/10.1109/TSMC.1981.4308636)
- Garey, Johnson (1983): *Crossing number is NP-complete*. [doi:10.1137/0604033](https://doi.org/10.1137/0604033)
- Tamassia (1987): *On embedding a graph in the grid with the minimum number of bends*.
  [doi:10.1137/0216030](https://doi.org/10.1137/0216030)
- Gansner, Koutsofios, North, Vo (1993): *A technique for drawing directed graphs*.
  [doi:10.1109/32.221135](https://doi.org/10.1109/32.221135)
- Brandes, Köpf (2001): fast and simple horizontal coordinate assignment.
  [doi:10.1007/3-540-45848-4_3](https://doi.org/10.1007/3-540-45848-4_3), with the
  [erratum](https://arxiv.org/abs/2008.01252).

## License

GNU General Public License version 2 or later; see [LICENSE](LICENSE).
