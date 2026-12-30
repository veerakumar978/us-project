import { useQuery } from '@tanstack/react-query';
import { getInterests, getSkills, getStates } from '../../../shared/api/identity';

const fixed = { staleTime: Infinity };
export const useSkills = () =>
  useQuery({ queryKey: ['reference', 'skills'], queryFn: getSkills, ...fixed });
export const useInterests = () =>
  useQuery({ queryKey: ['reference', 'interests'], queryFn: getInterests, ...fixed });
export const useStates = () =>
  useQuery({ queryKey: ['reference', 'states'], queryFn: getStates, ...fixed });
