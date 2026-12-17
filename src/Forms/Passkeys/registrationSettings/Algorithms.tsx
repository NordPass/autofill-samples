import type { Dispatch, SetStateAction } from 'react';
import type { CoseAlgorithm, IRegistrationSettings } from '../types';
import { COSE_ALGORITHM_NAMES, COSE_ALGORITHMS } from '../types';

export interface IAlgorithms {
  registrationSettings: IRegistrationSettings;
  setRegistrationSettings: Dispatch<SetStateAction<IRegistrationSettings>>;
}

export const Algorithms = ({ registrationSettings, setRegistrationSettings }: IAlgorithms) => {
  const { algorithms } = registrationSettings;

  // Selecting appends to the end, so the array order is the selection order (the priority).
  const toggleAlg = (alg: CoseAlgorithm) => {
    setRegistrationSettings(previous => ({
      ...previous,
      algorithms: previous.algorithms.includes(alg)
        ? previous.algorithms.filter(selected => selected !== alg)
        : [...previous.algorithms, alg],
    }));
  };

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm text-slate-300">Supported Public Key Algorithms</legend>
      <div className="grid grid-cols-3 gap-2 text-sm">
        {COSE_ALGORITHMS.map(alg => (
          <label className="flex items-center gap-2" key={alg}>
            <input
              type="checkbox"
              checked={algorithms.includes(alg)}
              onChange={() => toggleAlg(alg)}
            />
            {COSE_ALGORITHM_NAMES[alg]}
            {` (${alg})`}
          </label>
        ))}
      </div>
      <div className="text-sm">
        <span className="text-slate-400">Priority (in order of selection): </span>
        <code>{`[${algorithms.join(', ')}]`}</code>
      </div>
    </fieldset>
  );
};
