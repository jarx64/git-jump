import * as vscode from 'vscode';

import {
    type CollectedGitChange,
    type GitApi,
    type GitChange,
    type GitChangeGroup,
    type GitExtensionExports,
    type GitRepository
} from './types';

const GIT_EXTENSION_ID = 'vscode.git';

export async function getGitApi(): Promise<GitApi | undefined> {
    const gitExtension = vscode.extensions.getExtension<GitExtensionExports>(GIT_EXTENSION_ID);

    if (!gitExtension) {
        return undefined;
    }

    const gitExtensionExports = await gitExtension.activate();
    return gitExtensionExports.getAPI(1);
}

export function collectRepositoryChanges(repositories: readonly GitRepository[]): CollectedGitChange[] {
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