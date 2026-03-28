import * as path from 'node:path';
import * as vscode from 'vscode';

type GitChangeStatus = number;

const enum GitStatus {
    INDEX_MODIFIED = 0,
    INDEX_ADDED = 1,
    INDEX_DELETED = 2,
    INDEX_RENAMED = 3,
    INDEX_COPIED = 4,
    MODIFIED = 5,
    DELETED = 6,
    UNTRACKED = 7,
    IGNORED = 8,
    INTENT_TO_ADD = 9,
    INTENT_TO_RENAME = 10,
    TYPE_CHANGED = 11,
    ADDED_BY_US = 12,
    ADDED_BY_THEM = 13,
    DELETED_BY_US = 14,
    DELETED_BY_THEM = 15,
    BOTH_ADDED = 16,
    BOTH_DELETED = 17,
    BOTH_MODIFIED = 18
}

interface GitChange {
    readonly status: GitChangeStatus;
    readonly uri: vscode.Uri;
}

interface GitRepositoryState {
    readonly mergeChanges?: readonly GitChange[];
    readonly indexChanges?: readonly GitChange[];
    readonly workingTreeChanges: readonly GitChange[];
    readonly untrackedChanges?: readonly GitChange[];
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

type GitChangeGroup = 'merge' | 'index' | 'workingTree' | 'untracked';

interface CollectedGitChange {
    readonly group: GitChangeGroup;
    readonly status: GitChangeStatus;
    readonly uri: vscode.Uri;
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

            const changes = collectRepositoryChanges(git.repositories);

            if (!changes.length) {
                vscode.window.showInformationMessage('No Git changes found.');
                return;
            }

            const relativePathsByBasename = buildRelativePathsByBasename(changes);
            const occurrencesByUri = buildOccurrencesByUri(changes);

            // Match Quick Open more closely while also surfacing Git status text.
            const items: ChangedFileQuickPickItem[] = changes.map((change) => {
                const relativePath = vscode.workspace.asRelativePath(change.uri, false);
                const basename = path.basename(relativePath);
                const directory = path.dirname(relativePath);
                const hasDuplicateName = (relativePathsByBasename.get(basename)?.length ?? 0) > 1;
                const hasDuplicatePath = (occurrencesByUri.get(change.uri.toString()) ?? 0) > 1;
                const statusLetter = getStatusLetter(change.status);
                const descriptionParts = [`● ${statusLetter}`];

                if (hasDuplicatePath) {
                    descriptionParts.push(getGroupLabel(change.group));
                }

                if (hasDuplicateName && directory !== '.') {
                    descriptionParts.push(directory);
                }

                return {
                    label: basename,
                    description: descriptionParts.join('  '),
                    iconPath: vscode.ThemeIcon.File,
                    resourceUri: change.uri,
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

function getStatusLetter(status: GitChangeStatus): string {
    switch (status) {
        case GitStatus.INDEX_MODIFIED:
        case GitStatus.MODIFIED:
            return 'M';
        case GitStatus.INDEX_ADDED:
        case GitStatus.INTENT_TO_ADD:
            return 'A';
        case GitStatus.INDEX_DELETED:
        case GitStatus.DELETED:
            return 'D';
        case GitStatus.INDEX_RENAMED:
        case GitStatus.INTENT_TO_RENAME:
            return 'R';
        case GitStatus.INDEX_COPIED:
            return 'C';
        case GitStatus.UNTRACKED:
            return 'U';
        case GitStatus.IGNORED:
            return 'I';
        case GitStatus.TYPE_CHANGED:
            return 'T';
        case GitStatus.ADDED_BY_US:
        case GitStatus.ADDED_BY_THEM:
        case GitStatus.DELETED_BY_US:
        case GitStatus.DELETED_BY_THEM:
        case GitStatus.BOTH_ADDED:
        case GitStatus.BOTH_DELETED:
        case GitStatus.BOTH_MODIFIED:
            return '!';
        default: return '';
    }
}

function getGroupLabel(group: GitChangeGroup): string {
    switch (group) {
        case 'merge':
            return 'conflict';
        case 'index':
            return 'staged';
        case 'workingTree':
            return 'changes';
        case 'untracked':
            return 'untracked';
    }
}

function collectRepositoryChanges(repositories: readonly GitRepository[]): CollectedGitChange[] {
    const changes: CollectedGitChange[] = [];

    for (const repository of repositories) {
        pushChanges(changes, repository.state.mergeChanges, 'merge');
        pushChanges(changes, repository.state.indexChanges, 'index');
        pushChanges(changes, repository.state.workingTreeChanges, 'workingTree');
        pushChanges(changes, repository.state.untrackedChanges, 'untracked');
    }

    return changes;
}

function pushChanges(target: CollectedGitChange[], source: readonly GitChange[] | undefined, group: GitChangeGroup): void {
    for (const change of source ?? []) {
        target.push({
            group,
            status: change.status,
            uri: change.uri
        });
    }
}

function buildRelativePathsByBasename(changes: readonly CollectedGitChange[]): Map<string, string[]> {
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

function buildOccurrencesByUri(changes: readonly CollectedGitChange[]): Map<string, number> {
    const occurrencesByUri = new Map<string, number>();

    for (const change of changes) {
        const key = change.uri.toString();
        occurrencesByUri.set(key, (occurrencesByUri.get(key) ?? 0) + 1);
    }

    return occurrencesByUri;
}

export function deactivate() {}