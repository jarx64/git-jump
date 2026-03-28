import * as path from 'node:path';
import * as vscode from 'vscode';

type GitChangeStatus = 0 | 1 | 2 | 3;

interface GitChange {
    readonly status: GitChangeStatus;
    readonly uri: vscode.Uri;
}

interface GitRepositoryState {
    readonly workingTreeChanges: readonly GitChange[];
}

interface GitRepository {
    readonly rootUri: vscode.Uri;
    readonly state: GitRepositoryState;
}

interface GitApi {
    readonly repositories: readonly GitRepository[];
}

interface GitExtensionExports {
    getAPI(version: 1): GitApi;
}

interface ChangedFileQuickPickItem extends vscode.QuickPickItem {
    readonly fileUri: vscode.Uri;
}

export async function activate(context: vscode.ExtensionContext) {

    const disposable = vscode.commands.registerCommand(
        'gitChangeNavigator.showChangedFiles',
        async () => {

            // Get built-in Git extension
            const gitExtension = vscode.extensions.getExtension('vscode.git');

            if (!gitExtension) {
                vscode.window.showErrorMessage('Git extension not found.');
                return;
            }

            // Activate Git extension if not already active
            const gitExtensionExports = await gitExtension.activate() as GitExtensionExports;
            const git = gitExtensionExports.getAPI(1);

            if (!git.repositories.length) {
                vscode.window.showInformationMessage('No Git repositories found.');
                return;
            }

            // For now, use first repository
            const repo = git.repositories[0];

            const changes = repo.state.workingTreeChanges;

            if (!changes.length) {
                vscode.window.showInformationMessage('No modified or added files.');
                return;
            }

            const relativePathsByBasename = buildRelativePathsByBasename(changes);

            // Match Quick Open more closely: show just the file name, and only show
            // the parent path when the same file name exists in multiple locations.
            const items: ChangedFileQuickPickItem[] = changes.map((change) => {
                const relativePath = vscode.workspace.asRelativePath(change.uri, false);
                const basename = path.basename(relativePath);
                const directory = path.dirname(relativePath);
                const hasDuplicateName = (relativePathsByBasename.get(basename)?.length ?? 0) > 1;
                const descriptionParts = [getStatusIcon(change.status)];

                if (hasDuplicateName && directory !== '.') {
                    descriptionParts.push(directory);
                }

                return {
                    label: basename,
                    description: descriptionParts.join('  '),
                    fileUri: change.uri
                };
            });

            const selected = await vscode.window.showQuickPick(items, {
                placeHolder: 'Select a changed file to open'
            });

            if (!selected) {
                return;
            }

            const document = await vscode.workspace.openTextDocument(selected.fileUri);
            await vscode.window.showTextDocument(document);
        }
    );

    context.subscriptions.push(disposable);
}

function getStatusIcon(status: GitChangeStatus): string {
    switch (status) {
        case 0: return 'M'; // Modified
        case 1: return 'A'; // Added
        case 2: return 'D'; // Deleted
        case 3: return 'R'; // Renamed
        default: return '';
    }
}

function getStatusText(status: GitChangeStatus): string {
    switch (status) {
        case 0: return 'Modified';
        case 1: return 'Added';
        case 2: return 'Deleted';
        case 3: return 'Renamed';
        default: return '';
    }
}

function buildRelativePathsByBasename(changes: readonly GitChange[]): Map<string, string[]> {
    const relativePathsByBasename = new Map<string, string[]>();

    for (const change of changes) {
        const relativePath = vscode.workspace.asRelativePath(change.uri, false);
        const basename = path.basename(relativePath);
        const existingPaths = relativePathsByBasename.get(basename);

        if (existingPaths) {
            existingPaths.push(relativePath);
            continue;
        }

        relativePathsByBasename.set(basename, [relativePath]);
    }

    return relativePathsByBasename;
}

export function deactivate() {}