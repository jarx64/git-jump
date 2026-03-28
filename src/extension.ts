import * as vscode from 'vscode';
import { registerShowChangedFilesCommand } from './commands/showChangedFiles';

export async function activate(context: vscode.ExtensionContext) {
    registerShowChangedFilesCommand(context);
}

export function deactivate() {}