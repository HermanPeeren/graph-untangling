"""Makes workflow-graph.zip: the files of Joomla's workflow editor that use untangle.mjs.

The playground's blueprint unpacks this zip over a fresh Joomla 6.2 site. The blueprint
asks for workflow-graph.zip?v=<the start of its SHA-256>, written here each time, so a
browser or GitHub's cache never hands out the zip from before the last push.

    python make-overlay.py <path to a joomla-cms checkout of the branch, with the media built>

Build the media first, in that checkout:

    node --env-file=./build/production.env build/build.mjs build -n com_workflow

SPDX-License-Identifier: GPL-2.0-or-later
"""

import hashlib
import re
import sys
import zipfile
from pathlib import Path

FILES = [
    'administrator/components/com_workflow/src/Controller/GraphController.php',
    'administrator/components/com_workflow/src/Model/GraphModel.php',
    'administrator/components/com_workflow/src/View/Graph/HtmlView.php',
    'administrator/components/com_workflow/tmpl/graph/default_texts.php',
    'administrator/language/en-GB/com_workflow.ini',
    'media/com_workflow/css/workflow-graph.css',
    'media/com_workflow/css/workflow-graph.min.css',
    'media/com_workflow/js/workflow-graph.js',
    'media/com_workflow/js/workflow-graph.min.js',
    'media/com_workflow/js/workflow-graph-client.js',
    'media/com_workflow/js/workflow-graph-client.min.js',
    'media/com_workflow/js/workflow-layout-worker.js',
    'media/com_workflow/js/workflow-layout-worker.min.js',
]

root = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
target = Path(__file__).with_name('workflow-graph.zip')

with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED) as zip:
    for name in FILES:
        zip.write(root / name, name)

version = hashlib.sha256(target.read_bytes()).hexdigest()[:12]
blueprint = target.with_name('blueprint.json')
text, count = re.subn(r'"url": "workflow-graph\.zip(\?v=[0-9a-f]*)?"', f'"url": "workflow-graph.zip?v={version}"',
                      blueprint.read_text(encoding='utf-8'))
if count != 1:
    sys.exit(f'{blueprint}: no single "url": "workflow-graph.zip" to give the version')
blueprint.write_text(text, encoding='utf-8', newline='')

print(f'{target}: {len(FILES)} files, version {version}')
