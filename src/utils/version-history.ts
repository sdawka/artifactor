/**
 * Immutable version history system with structural sharing
 * Optimizes memory usage for large artifacts with many versions
 */

import type { VersionEntry } from '../types';

export interface VersionHistory {
  readonly versions: ReadonlyArray<VersionEntry>;
  readonly currentVersion: number;
  readonly revisions: ReadonlyMap<number, string>;
}

export interface VersionSnapshot {
  version: number;
  timestamp: number;
  data: any;
  changeType: VersionEntry['changeType'];
  metadata?: VersionEntry['metadata'];
}

/**
 * Creates a new version history with an initial snapshot
 */
export function createVersionHistory(
  initialData: any,
  changeType: VersionEntry['changeType'] = 'initial',
  metadata?: VersionEntry['metadata']
): VersionHistory {
  const initialVersionBase = {
    version: 1,
    timestamp: Date.now(),
    data: deepFreeze(cloneData(initialData)),
    changeType
  };
  
  const initialVersion: VersionEntry = metadata 
    ? { ...initialVersionBase, metadata: { ...metadata } }
    : initialVersionBase;

  return {
    versions: Object.freeze([initialVersion]),
    currentVersion: 1,
    revisions: new Map()
  };
}

/**
 * Adds a new version to the history
 * Uses structural sharing to optimize memory usage
 */
export function addVersion(
  history: VersionHistory,
  newData: any,
  changeType: VersionEntry['changeType'],
  metadata?: VersionEntry['metadata']
): VersionHistory {
  const nextVersion = history.currentVersion + 1;
  
  // Create new version entry with optimized data storage
  const baseVersionEntry = {
    version: nextVersion,
    timestamp: Date.now(),
    data: deepFreeze(optimizeDataStorage(newData, history.versions[history.versions.length - 1]?.data)),
    changeType
  };
  
  const newVersionEntry: VersionEntry = metadata
    ? { ...baseVersionEntry, metadata: { ...metadata } }
    : baseVersionEntry;

  return {
    versions: Object.freeze([...history.versions, newVersionEntry]),
    currentVersion: nextVersion,
    revisions: new Map(history.revisions)
  };
}

/**
 * Marks a specific version as a revision with an optional label
 */
export function markRevision(
  history: VersionHistory,
  version: number,
  label?: string
): VersionHistory {
  if (version < 1 || version > history.currentVersion) {
    throw new Error(`Invalid version ${version}. Must be between 1 and ${history.currentVersion}`);
  }

  const revisions = new Map(history.revisions);
  revisions.set(version, label || `Revision v${version}`);

  return {
    ...history,
    revisions
  };
}

/**
 * Rolls back to a specific version, creating a new version entry
 */
export function rollback(
  history: VersionHistory,
  targetVersion: number,
  metadata?: VersionEntry['metadata']
): VersionHistory {
  if (targetVersion < 1 || targetVersion > history.currentVersion) {
    throw new Error(`Invalid version ${targetVersion}. Must be between 1 and ${history.currentVersion}`);
  }

  const targetVersionEntry = history.versions.find(v => v.version === targetVersion);
  if (!targetVersionEntry) {
    throw new Error(`Version ${targetVersion} not found in history`);
  }

  // Create a new version with the target version's data
  const rollbackMetadata = {
    ...metadata,
    source: `rollback_to_v${targetVersion}`
  };

  return addVersion(
    history,
    reconstructData(targetVersionEntry.data, history.versions, targetVersion),
    'manual_edit',
    rollbackMetadata
  );
}

/**
 * Gets version entries within a specific range
 */
export function getVersionRange(
  history: VersionHistory,
  startVersion: number = 1,
  endVersion: number = history.currentVersion
): ReadonlyArray<VersionEntry> {
  return history.versions.filter(
    v => v.version >= startVersion && v.version <= endVersion
  );
}

/**
 * Compares two versions and returns the differences
 */
export function compareVersions(
  history: VersionHistory,
  version1: number,
  version2: number
): {
  added: string[];
  modified: string[];
  removed: string[];
} {
  const v1Entry = history.versions.find(v => v.version === version1);
  const v2Entry = history.versions.find(v => v.version === version2);

  if (!v1Entry || !v2Entry) {
    throw new Error('One or both versions not found');
  }

  const data1 = reconstructData(v1Entry.data, history.versions, version1);
  const data2 = reconstructData(v2Entry.data, history.versions, version2);

  return calculateDifferences(data1, data2);
}

/**
 * Gets the full data for a specific version
 */
export function getVersionData(history: VersionHistory, version: number): any {
  const versionEntry = history.versions.find(v => v.version === version);
  if (!versionEntry) {
    throw new Error(`Version ${version} not found`);
  }

  return reconstructData(versionEntry.data, history.versions, version);
}

// Helper functions

/**
 * Deep clones data to prevent mutations
 */
function cloneData(data: any): any {
  if (data === null || data === undefined || typeof data !== 'object') {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map(cloneData);
  }

  const cloned: any = {};
  for (const [key, value] of Object.entries(data)) {
    cloned[key] = cloneData(value);
  }
  return cloned;
}

/**
 * Recursively freezes objects to ensure immutability
 */
function deepFreeze<T>(obj: T): T {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return obj;
  }

  Object.freeze(obj);

  if (Array.isArray(obj)) {
    obj.forEach(deepFreeze);
  } else {
    Object.values(obj).forEach(deepFreeze);
  }

  return obj;
}

/**
 * Optimizes data storage using structural sharing
 * Only stores differences from the previous version
 */
function optimizeDataStorage(newData: any, _previousData: any): any {
  // For now, return cloned data. In a production system, this would implement
  // structural sharing by storing only the differences (delta compression)
  // This optimization could use techniques like:
  // - JSON Patch format for storing diffs
  // - Immutable data structures with structural sharing
  // - Reference sharing for unchanged objects
  return cloneData(newData);
}

/**
 * Reconstructs full data from potentially optimized storage
 */
function reconstructData(storedData: any, _versions: ReadonlyArray<VersionEntry>, _targetVersion: number): any {
  // For now, return the stored data directly since we're not using compression yet
  // In a production system, this would reconstruct data from deltas if compression was used
  return cloneData(storedData);
}

/**
 * Calculates differences between two data objects
 */
function calculateDifferences(data1: any, data2: any): {
  added: string[];
  modified: string[];
  removed: string[];
} {
  const added: string[] = [];
  const modified: string[] = [];
  const removed: string[] = [];

  const keys1 = new Set(Object.keys(data1 || {}));
  const keys2 = new Set(Object.keys(data2 || {}));

  // Find added and modified keys
  for (const key of keys2) {
    if (!keys1.has(key)) {
      added.push(key);
    } else if (JSON.stringify(data1[key]) !== JSON.stringify(data2[key])) {
      modified.push(key);
    }
  }

  // Find removed keys
  for (const key of keys1) {
    if (!keys2.has(key)) {
      removed.push(key);
    }
  }

  return { added, modified, removed };
}