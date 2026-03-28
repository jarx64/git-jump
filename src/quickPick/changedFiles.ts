import * as path from 'node:path';
import * as vscode from 'vscode';

import {
    type CollectedGitChange,
    type GitChangeGroup,
    type GitChangeStatus,
    GitStatus
} from '../git/types';

export interface ChangedFileQuickPickItem extends vscode.QuickPickItem {
    readonly fileUri: vscode.Uri;
}

export function toChangedFileQuickPickItems(changes: readonly CollectedGitChange[]): ChangedFileQuickPickItem[] {
    const relativePathsByBasename = buildRelativePathsByBasename(changes);
    const occurrencesByUri = buildOccurrencesByUri(changes);

    return changes.map((change) => {
        const relativePath = vscode.workspace.asRelativePath(change.uri, false);
        const basename = path.basename(relativePath);
        const directory = path.dirname(relativePath);
        const hasDuplicateName = (relativePathsByBasename.get(basename)?.length ?? 0) > 1;
        const hasDuplicatePath = (occurrencesByUri.get(change.uri.toString()) ?? 0) > 1;
        const descriptionParts = [`● ${getStatusLetter(change.status)}`];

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
        } satisfies ChangedFileQuickPickItem;
    });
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
        default:
            return '';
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