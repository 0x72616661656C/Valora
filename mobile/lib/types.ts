export type ReportCategory =
  | 'assedio'
  | 'estupro_marital'
  | 'violencia_fisica_emocional'
  | 'sequestro';

export type RegisteredUser = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
};

export const REPORT_CATEGORIES: { value: ReportCategory; label: string }[] = [
  { value: 'assedio', label: 'Assédio' },
  { value: 'estupro_marital', label: 'Estupro marital' },
  { value: 'violencia_fisica_emocional', label: 'Violência física e emocional' },
  { value: 'sequestro', label: 'Sequestro' },
];
