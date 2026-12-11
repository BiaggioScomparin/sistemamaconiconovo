/**
 * Shared formatting and dimension constants for GOIB and SOGLIA member cards.
 */

export const CARD_ASPECT_RATIO = '85.6 / 53.98';

export const formatCardDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '-';
  const cleanDate = dateStr.trim();
  if (!cleanDate) return '-';

  // Parse ISO date-only prefix safely without UTC-to-local day shift
  const datePart = cleanDate.split('T')[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const [year, month, day] = datePart.split('-');
    return `${day}/${month}/${year}`;
  }

  try {
    const date = new Date(cleanDate);
    if (isNaN(date.getTime())) return '-';
    return date.toLocaleDateString('pt-BR');
  } catch {
    return '-';
  }
};

export const getDegreeAbbrevPT = (degree: string | null | undefined): string => {
  switch (degree) {
    case 'Aprendiz':
      return 'Apr∴';
    case 'Companheiro':
      return 'Comp∴';
    case 'Mestre':
      return 'M∴M∴';
    case 'Mestre Instalado':
      return 'M∴I∴';
    default:
      return 'Apr∴';
  }
};

export const getDegreeAbbrevEN = (degree: string | null | undefined): string => {
  switch (degree) {
    case 'Aprendiz':
      return 'Entered Apprentice (A∴)';
    case 'Companheiro':
      return 'Fellowcraft (F∴C∴)';
    case 'Mestre':
      return 'Master Mason (M∴M∴)';
    case 'Mestre Instalado':
      return 'Installed Master (M∴I∴)';
    default:
      return 'Master Mason (M∴M∴)';
  }
};
