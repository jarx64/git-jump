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

            // Map changes to QuickPick items
            const items: ChangedFileQuickPickItem[] = changes.map((change) => ({
                label: `${getStatusIcon(change.status)} ${vscode.workspace.asRelativePath(change.uri)}`,
                description: getStatusText(change.status),
                detail: change.uri.fsPath,
                fileUri: change.uri
            }));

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

export function deactivate() {}