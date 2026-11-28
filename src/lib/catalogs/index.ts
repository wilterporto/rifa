import { CIDADES_DIFERENTES_500 } from './cidades-diferentes';
import { CIDADES_BRASIL_500 } from './cidades-brasil';
import { NOMES_PESSOAS_500 } from './pessoas';
import { NOMES_CARROS_500 } from './carros';
import { NOMES_ANIMAIS_500 } from './animais';
import { NOMES_PASSAROS_500 } from './passaros';
import { POVOS_INDIGENAS_500 } from './povos-indigenas';
import { NamingTheme, TicketType } from '../types/enums';

export interface GeneratedTicketItem {
  number: number;
  cityName: string;
  stateUf: string;
  displayName: string;
}

export function getThemeTicketItems(
  ticketType: TicketType | string,
  theme: NamingTheme | string | undefined | null,
  quantity: number
): GeneratedTicketItem[] {
  const result: GeneratedTicketItem[] = [];

  if (ticketType === TicketType.NUMEROS || ticketType === 'NUMEROS') {
    for (let i = 1; i <= quantity; i++) {
      const pad = String(i).padStart(String(quantity).length, '0');
      result.push({
        number: i,
        cityName: '',
        stateUf: '',
        displayName: `Nº ${pad}`,
      });
    }
    return result;
  }

  // Se for nomes temáticos
  switch (theme) {
    case NamingTheme.CIDADES_DIFERENTES_BRASIL:
    case 'CIDADES_DIFERENTES_BRASIL': {
      const slice = CIDADES_DIFERENTES_500.slice(0, quantity);
      return slice.map((c, idx) => ({
        number: idx + 1,
        cityName: c.cityName,
        stateUf: c.stateUf,
        displayName: c.displayName,
      }));
    }
    case NamingTheme.CIDADES_BRASIL:
    case 'CIDADES_BRASIL': {
      const slice = CIDADES_BRASIL_500.slice(0, quantity);
      return slice.map((c, idx) => ({
        number: idx + 1,
        cityName: c.cityName,
        stateUf: c.stateUf,
        displayName: c.displayName,
      }));
    }
    case NamingTheme.PESSOAS:
    case 'PESSOAS': {
      const slice = NOMES_PESSOAS_500.slice(0, quantity);
      return slice.map((p, idx) => ({
        number: idx + 1,
        cityName: p,
        stateUf: '',
        displayName: p,
      }));
    }
    case NamingTheme.CARROS:
    case 'CARROS': {
      const slice = NOMES_CARROS_500.slice(0, quantity);
      return slice.map((car, idx) => ({
        number: idx + 1,
        cityName: car,
        stateUf: '',
        displayName: car,
      }));
    }
    case NamingTheme.ANIMAIS:
    case 'ANIMAIS': {
      const slice = NOMES_ANIMAIS_500.slice(0, quantity);
      return slice.map((a, idx) => ({
        number: idx + 1,
        cityName: a,
        stateUf: '',
        displayName: a,
      }));
    }
    case NamingTheme.PASSAROS:
    case 'PASSAROS': {
      const slice = NOMES_PASSAROS_500.slice(0, quantity);
      return slice.map((b, idx) => ({
        number: idx + 1,
        cityName: b,
        stateUf: '',
        displayName: b,
      }));
    }
    case NamingTheme.POVOS_INDIGENAS:
    case 'POVOS_INDIGENAS': {
      const slice = POVOS_INDIGENAS_500.slice(0, quantity);
      return slice.map((ind, idx) => ({
        number: idx + 1,
        cityName: ind,
        stateUf: '',
        displayName: ind,
      }));
    }
    default: {
      // Padrão para cidades diferentes
      const slice = CIDADES_DIFERENTES_500.slice(0, quantity);
      return slice.map((c, idx) => ({
        number: idx + 1,
        cityName: c.cityName,
        stateUf: c.stateUf,
        displayName: c.displayName,
      }));
    }
  }
}
