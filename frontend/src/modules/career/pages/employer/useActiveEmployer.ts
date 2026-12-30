import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { getMyEmployers } from '../../../../shared/api/career';

export function useActiveEmployer() {
  const [chosenId, setChosenId] = useState<string>(() => {
    try {
      return sessionStorage.getItem('ucareer_employer_id') ?? '';
    } catch {
      return '';
    }
  });

  const query = useQuery({ queryKey: ['career', 'employers'], queryFn: getMyEmployers });
  const employers = query.data?.items ?? [];
  const active = employers.find((e) => e.id === chosenId) ?? employers[0] ?? null;

  const select = (id: string) => {
    setChosenId(id);
    try {
      sessionStorage.setItem('ucareer_employer_id', id);
    } catch {
      // ignore storage restrictions
    }
  };

  return { query, employers, active, select };
}
