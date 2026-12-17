import type { IStoredCredential } from './types';
import type { TSignal } from './utils';
import { useCallback, useState } from 'react';
import {
  deleteCredential,
  getStoredCredentials,
  isSignalSupported,
  renameCredential,
  sendSignal,
  toSignalCredentialId,
} from './utils';

const SIGNALS: TSignal[] = [
  'signalUnknownCredential',
  'signalAllAcceptedCredentials',
  'signalCurrentUserDetails',
];

const ACTION_CLASS =
  'bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded text-xs text-white whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-slate-700';

export const StoredCredentials = ({ setOutput }: { setOutput: (output: string) => void }) => {
  const [, setRefresh] = useState(0);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [signalPanel, setSignalPanel] = useState<{
    id: string;
    kind: 'accepted' | 'rename';
  } | null>(null);
  const [newName, setNewName] = useState('');

  const credentials = getStoredCredentials();
  const unsupportedSignals = SIGNALS.filter(signal => !isSignalSupported(signal));
  const rpId = window.location.hostname;

  const handleDelete = useCallback((id: string) => {
    deleteCredential(id);
    setRefresh(prev => prev + 1);
    setDeleteConfirm(null);
  }, []);

  const handleClearAll = useCallback(() => {
    localStorage.removeItem('demoStoredCredentials');
    setRefresh(prev => prev + 1);
    setDeleteConfirm(null);
  }, []);

  const handleSignalDeleted = (credential: IStoredCredential) => {
    void sendSignal(setOutput, 'signalUnknownCredential', {
      rpId,
      credentialId: toSignalCredentialId(credential.credentialId),
    });
  };

  const handleSignalAccepted = (credential: IStoredCredential, isAccepted: boolean) => {
    if (!credential.userId) {
      return;
    }

    setSignalPanel(null);
    void sendSignal(setOutput, 'signalAllAcceptedCredentials', {
      rpId,
      userId: credential.userId,
      allAcceptedCredentialIds: isAccepted ? [toSignalCredentialId(credential.credentialId)] : [],
    });
  };

  const handleRename = (credential: IStoredCredential) => {
    const name = newName.trim();
    if (!credential.userId || !name) {
      return;
    }

    renameCredential(credential.id, name);
    setRefresh(prev => prev + 1);
    setSignalPanel(null);
    void sendSignal(setOutput, 'signalCurrentUserDetails', {
      rpId,
      userId: credential.userId,
      name,
      displayName: name,
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold underline">
          Stored Credentials ({credentials.length})
        </h2>
        {credentials.length > 0 && (
          <button
            onClick={() => setDeleteConfirm('all')}
            className="bg-red-600 hover:bg-red-700 px-2 py-1 rounded text-sm text-white"
          >
            Clear All
          </button>
        )}
      </div>

      {credentials.length > 0 && unsupportedSignals.length > 0 && (
        <p className="text-xs text-amber-400">
          Not supported in this browser: {unsupportedSignals.join(', ')}
        </p>
      )}

      {deleteConfirm === 'all' && (
        <div className="bg-slate-900 border border-red-600 rounded-lg p-3 space-y-2">
          <p className="text-white">Are you sure you want to delete all credentials?</p>
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => setDeleteConfirm(null)}
              className="bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded text-sm text-white"
            >
              Cancel
            </button>
            <button
              onClick={handleClearAll}
              className="bg-red-600 hover:bg-red-700 px-3 py-1 rounded text-sm text-white"
            >
              Delete All
            </button>
          </div>
        </div>
      )}

      {credentials.length === 0 ? (
        <p className="text-slate-400 text-sm">No credentials stored yet</p>
      ) : (
        <div className="space-y-3">
          {credentials.map(credential => {
            const isPanelOpen = signalPanel?.id === credential.id;

            return (
              <div
                key={credential.id}
                className="bg-slate-900 border border-slate-700 rounded-lg p-3 space-y-2"
              >
                {deleteConfirm === credential.id && (
                  <div className="bg-slate-800 border border-red-600 rounded p-2 mb-2">
                    <p className="text-white text-sm mb-2">Delete this credential?</p>
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded text-xs text-white"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleDelete(credential.id)}
                        className="bg-red-600 hover:bg-red-700 px-2 py-1 rounded text-xs text-white"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
                {isPanelOpen && signalPanel.kind === 'accepted' && (
                  <div className="bg-slate-800 border border-slate-600 rounded p-2 mb-2">
                    <p className="text-white text-sm mb-2">Is this passkey on the accepted list?</p>
                    <div className="flex flex-wrap gap-2 justify-end">
                      <button onClick={() => setSignalPanel(null)} className={ACTION_CLASS}>
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSignalAccepted(credential, false)}
                        className={ACTION_CLASS}
                      >
                        No, send an empty list
                      </button>
                      <button
                        onClick={() => handleSignalAccepted(credential, true)}
                        className="bg-white text-black px-2 py-1 rounded text-xs whitespace-nowrap"
                      >
                        Yes, send it on the list
                      </button>
                    </div>
                  </div>
                )}
                {isPanelOpen && signalPanel.kind === 'rename' && (
                  <form
                    className="bg-slate-800 border border-slate-600 rounded p-2 mb-2 space-y-2"
                    onSubmit={event => {
                      event.preventDefault();
                      handleRename(credential);
                    }}
                  >
                    <label className="block text-white text-sm space-y-1">
                      <span>New user name</span>
                      <input
                        className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-white"
                        value={newName}
                        onChange={event => setNewName(event.target.value)}
                        required
                      />
                    </label>
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setSignalPanel(null)}
                        className={ACTION_CLASS}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="bg-white text-black px-2 py-1 rounded text-xs whitespace-nowrap"
                      >
                        Rename
                      </button>
                    </div>
                  </form>
                )}
                <div className="space-y-1">
                  <p className="font-semibold text-white">{credential.username}</p>
                  <p className="text-xs text-slate-400">
                    ID: {credential.credentialId.substring(0, 20)}
                    ...
                  </p>
                  <p className="text-xs text-slate-400">Algorithm: {credential.algorithm}</p>
                  <p className="text-xs text-slate-400">
                    Created: {new Date(credential.timestamp).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleSignalDeleted(credential)}
                    disabled={unsupportedSignals.includes('signalUnknownCredential')}
                    className={ACTION_CLASS}
                  >
                    Signal passkey deleted
                  </button>
                  <button
                    onClick={() => setSignalPanel({ id: credential.id, kind: 'accepted' })}
                    disabled={
                      !credential.userId ||
                      unsupportedSignals.includes('signalAllAcceptedCredentials')
                    }
                    className={ACTION_CLASS}
                  >
                    Signal accepted passkeys
                  </button>
                  <button
                    onClick={() => {
                      setNewName(credential.username);
                      setSignalPanel({ id: credential.id, kind: 'rename' });
                    }}
                    disabled={
                      !credential.userId || unsupportedSignals.includes('signalCurrentUserDetails')
                    }
                    className={ACTION_CLASS}
                  >
                    Rename user
                  </button>
                  {deleteConfirm !== credential.id && (
                    <button
                      onClick={() => setDeleteConfirm(credential.id)}
                      className="bg-red-600 hover:bg-red-700 px-2 py-1 rounded text-xs text-white whitespace-nowrap"
                    >
                      Delete
                    </button>
                  )}
                </div>
                {!credential.userId && (
                  <p className="text-xs text-amber-400">
                    Registered before the page stored user IDs. Register it again to signal accepted
                    passkeys or rename the user.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
