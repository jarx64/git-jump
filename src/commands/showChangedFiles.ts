import * as vscode from 'vscode';

import { collectRepositoryChanges, getGitApi } from '../git/service';
import { toChangedFileQuickPickItems } from '../quickPick/changedFiles';

export const SHOW_CHANGED_FILES_COMMAND = 'gitJump.showChangedFiles';

export function registerShowChangedFilesCommand(context: vscode.ExtensionContext): void {
    const disposable = vscode.commands.registerCommand(SHOW_CHANGED_FILES_COMMAND, async () => {
        const git = await getGitApi();

        if (!git) {
            vscode.window.showErrorMessage('Git Jump: the built-in Git extension is not available or is disabled.');
            return;
        }

        if (!git.repositories.length) {
            vscode.window.showInformationMessage('Git Jump: no Git repositories found.');
            return;
        }

        const changes = collectRepositoryChanges(git.repositories);

        if (!changes.length) {
            vscode.window.showInformationMessage('Git Jump: no Git changes found.');
            return;
        }

        const items = toChangedFileQuickPickItems(changes);
        const selected = await vscode.window.showQuickPick(items, {
            placeHolder: 'Select a changed file to open',
            matchOnDescription: true
        });

        if (!selected) {
            return;
        }

        if (!(await fileExists(selected.fileUri))) {
            vscode.window.showWarningMessage(
                `Git Jump: "${vscode.workspace.asRelativePath(selected.fileUri, false)}" was deleted and cannot be opened.`
            );
            return;
        }

        // `vscode.open` handles binary files (images, PDFs, ...) and custom editors,
        // unlike `openTextDocument`, which throws for non-text files.
        await vscode.commands.executeCommand('vscode.open', selected.fileUri);
    });

    context.subscriptions.push(disposable);
}

async function fileExists(uri: vscode.Uri): Promise<boolean> {
    try {
        await vscode.workspace.fs.stat(uri);
        return true;
    } catch {
        return false;
    }
}
