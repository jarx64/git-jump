import * as vscode from 'vscode';

import { collectRepositoryChanges, getGitApi } from '../git/service';
import { toChangedFileQuickPickItems } from '../quickPick/changedFiles';

export function registerShowChangedFilesCommand(context: vscode.ExtensionContext): void {
    const disposable = vscode.commands.registerCommand(
        'gitChangeNavigator.showChangedFiles',
        async () => {
            const git = await getGitApi();

            if (!git) {
                vscode.window.showErrorMessage('Git extension not found.');
                return;
            }

            if (!git.repositories.length) {
                vscode.window.showInformationMessage('No Git repositories found.');
                return;
            }

            const changes = collectRepositoryChanges(git.repositories);

            if (!changes.length) {
                vscode.window.showInformationMessage('No Git changes found.');
                return;
            }

            const items = toChangedFileQuickPickItems(changes);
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