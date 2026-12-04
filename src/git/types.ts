import * as vscode from 'vscode';

export type GitChangeStatus = number;

export const enum GitStatus {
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

export interface GitChange {
    readonly status: GitChangeStatus;
    readonly uri: vscode.Uri;
}

export interface GitRepositoryState {
    readonly mergeChanges?: readonly GitChange[];
    readonly indexChanges?: readonly GitChange[];
    readonly workingTreeChanges: readonly GitChange[];
    readonly untrackedChanges?: readonly GitChange[];
}

export interface GitRepository {
    readonly rootUri: vscode.Uri;
    readonly state: GitRepositoryState;
}

export type GitApiState = 'uninitialized' | 'initialized';

export interface GitApi {
    readonly state: GitApiState;
    readonly onDidChangeState: vscode.Event<GitApiState>;
    readonly repositories: readonly GitRepository[];
}

export interface GitExtensionExports {
    readonly enabled: boolean;
    getAPI(version: 1): GitApi;
}

export type GitChangeGroup = 'merge' | 'index' | 'workingTree' | 'untracked';

export interface CollectedGitChange {
    readonly group: GitChangeGroup;
    readonly status: GitChangeStatus;
    readonly uri: vscode.Uri;
}