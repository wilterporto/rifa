/**
 * Utilitários de validação e formatação de CPF (Cadastro de Pessoas Físicas)
 * Em conformidade com as regras oficiais da Receita Federal do Brasil.
 */

export function cleanCpf(cpf: string): string {
  if (!cpf) return '';
  return cpf.replace(/\D/g, '');
}

export function formatCpf(cpf: string): string {
  const clean = cleanCpf(cpf);
  if (clean.length !== 11) return cpf;
  return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

export interface CpfValidationResult {
  valid: boolean;
  cleanCpf?: string;
  formattedCpf?: string;
  error?: string;
}

export function validateCpf(cpf: string): CpfValidationResult {
  if (!cpf || typeof cpf !== 'string') {
    return { valid: false, error: 'O CPF é obrigatório.' };
  }

  const clean = cleanCpf(cpf);

  if (clean.length !== 11) {
    return { valid: false, error: 'O CPF deve conter exatamente 11 dígitos numéricos.' };
  }

  // Rejeita sequências de dígitos iguais conhecidas (ex: 000.000.000-00, 111.111.111-11)
  if (/^(\d)\1{10}$/.test(clean)) {
    return { valid: false, error: 'CPF inválido (dígitos repetidos).' };
  }

  // Validação do 1º dígito verificador
  let sum1 = 0;
  for (let i = 0; i < 9; i++) {
    sum1 += parseInt(clean.charAt(i), 10) * (10 - i);
  }
  let rest1 = (sum1 * 10) % 11;
  if (rest1 === 10 || rest1 === 11) rest1 = 0;
  if (rest1 !== parseInt(clean.charAt(9), 10)) {
    return { valid: false, error: 'CPF inválido (primeiro dígito verificador incorreto).' };
  }

  // Validação do 2º dígito verificador
  let sum2 = 0;
  for (let i = 0; i < 10; i++) {
    sum2 += parseInt(clean.charAt(i), 10) * (11 - i);
  }
  let rest2 = (sum2 * 10) % 11;
  if (rest2 === 10 || rest2 === 11) rest2 = 0;
  if (rest2 !== parseInt(clean.charAt(10), 10)) {
    return { valid: false, error: 'CPF inválido (segundo dígito verificador incorreto).' };
  }

  return {
    valid: true,
    cleanCpf: clean,
    formattedCpf: formatCpf(clean),
  };
}
