import { useCallback, useEffect, useRef, useState } from 'react';
import type { WebGLRenderer } from 'three';
import { disposeModel } from './assetResources';
import type { ModelAsset } from './project';
import { DEFAULT_PROJECT, openProjectStorage, readProject, saveProject, type ModelProject } from './projectStorage';

type SaveStatus = 'opening' | 'ready' | 'saving' | 'saved' | 'error' | 'unavailable';

export function useSavedProject(showToast: (message: string) => void, getRenderer: () => WebGLRenderer | undefined) {
  const [project, setProject] = useState(DEFAULT_PROJECT);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('opening');
  const current = useRef(project);
  const database = useRef<IDBDatabase | null>(null);
  const writeVersion = useRef(0);
  const assetObjects = useRef(new Map<string, NonNullable<ModelAsset['object']>>());

  useEffect(() => {
    let active = true;
    let connection: IDBDatabase | undefined;
    async function restore() {
      try {
        connection = await openProjectStorage();
        if (!active) {
          connection.close();
          return;
        }
        const restored = await readProject(connection, getRenderer());
        if (!active) {
          restored?.project.models.forEach(({ object }) => { if (object) disposeModel(object); });
          return;
        }
        database.current = connection;
        if (restored) {
          restored.project.models.forEach(({ id, object }) => {
            if (object) assetObjects.current.set(id, object);
          });
          current.current = restored.project;
          setProject(restored.project);
          if (restored.failed.length) showToast(`Could not reopen ${restored.failed.join(', ')}.`);
        }
        setSaveStatus(restored ? 'saved' : 'ready');
      } catch {
        if (active) setSaveStatus('unavailable');
      }
    }
    void restore();
    return () => {
      active = false;
      database.current = null;
      connection?.close();
    };
  }, [getRenderer, showToast]);

  const persist = useCallback((next: ModelProject) => {
    const connection = database.current;
    if (!connection) return;
    const version = ++writeVersion.current;
    setSaveStatus('saving');
    void saveProject(connection, next).then(
      () => { if (database.current === connection && version === writeVersion.current) setSaveStatus('saved'); },
      () => { if (database.current === connection && version === writeVersion.current) setSaveStatus('error'); },
    );
  }, []);

  const updateProject = useCallback((update: (previous: ModelProject) => ModelProject) => {
    const next = update(current.current);
    if (next === current.current) return;
    current.current = next;
    setProject(next);
    persist(next);
  }, [persist]);

  return { project, updateProject, assetObjects, saveStatus, retrySave: () => persist(current.current) };
}
