import { useState } from 'react';
import { storage } from '../services/apiClient';

export default function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => storage.readJson(key, initialValue));

  const save = (next) => {
    const resolved = typeof next === 'function' ? next(value) : next;
    setValue(resolved);
    storage.writeJson(key, resolved);
  };

  return [value, save];
}
