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
const GIT_INIT_TIMEOUT_MS = 5000;

export async function getGitApi(): Promise<GitApi | undefined> {
    const gitExtension = vscode.extensions.getExtension<GitExtensionExports>(GIT_EXTENSION_ID);

    if (!gitExtension) {
        return undefined;
    }

    try {
        const gitExtensionExports = gitExtension.isActive ? gitExtension.exports : await gitExtension.activate();

        if (!gitExtensionExports.enabled) {
            return undefined;
        }

        const api = gitExtensionExports.getAPI(1);
        await waitForInitialization(api);
        return api;
    } catch {
        return undefined;
    }
}

/**
 * Right after startup the Git extension may not have discovered repositories yet.
 * Wait (briefly) for it to finish so the command does not report "no repositories".
 */
function waitForInitialization(api: GitApi): Promise<void> {
    if (api.state !== 'uninitialized') {
        return Promise.resolve();
    }

    return new Promise((resolve) => {
        const timer = setTimeout(done, GIT_INIT_TIMEOUT_MS);
        const listener = api.onDidChangeState((state) => {
            if (state === 'initialized') {
                done();
            }
        });

        function done(): void {
            clearTimeout(timer);
            listener.dispose();
            resolve();
        }
    });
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
