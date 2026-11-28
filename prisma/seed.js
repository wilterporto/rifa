const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const CITIES = [
  // Cidades solicitadas de Alagoas no topo
  { number: 1, cityName: "Quebrangulo", stateUf: "AL", displayName: "Quebrangulo - AL" },
  { number: 2, cityName: "Jacaré dos Homens", stateUf: "AL", displayName: "Jacaré dos Homens - AL" },
  { number: 3, cityName: "Marimbondo", stateUf: "AL", displayName: "Marimbondo - AL" },
  { number: 4, cityName: "Tanque d'Arca", stateUf: "AL", displayName: "Tanque d'Arca - AL" },
  { number: 5, cityName: "Poço das Trincheiras", stateUf: "AL", displayName: "Poço das Trincheiras - AL" },
  { number: 6, cityName: "Olho d'Água das Flores", stateUf: "AL", displayName: "Olho d'Água das Flores - AL" },
  { number: 7, cityName: "Jaramataia", stateUf: "AL", displayName: "Jaramataia - AL" },
  { number: 8, cityName: "Feliz Deserto", stateUf: "AL", displayName: "Feliz Deserto - AL" },
  { number: 9, cityName: "Roteiro", stateUf: "AL", displayName: "Roteiro - AL" },
  { number: 10, cityName: "Chã Preta", stateUf: "AL", displayName: "Chã Preta - AL" },

  // Rio Grande do Sul
  { number: 11, cityName: "Não-Me-Toque", stateUf: "RS", displayName: "Não-Me-Toque - RS" },
  { number: 12, cityName: "Anta Gorda", stateUf: "RS", displayName: "Anta Gorda - RS" },
  { number: 13, cityName: "Travesseiro", stateUf: "RS", displayName: "Travesseiro - RS" },
  { number: 14, cityName: "Espumoso", stateUf: "RS", displayName: "Espumoso - RS" },
  { number: 15, cityName: "Tio Hugo", stateUf: "RS", displayName: "Tio Hugo - RS" },
  { number: 16, cityName: "Formigueiro", stateUf: "RS", displayName: "Formigueiro - RS" },
  { number: 17, cityName: "Rolador", stateUf: "RS", displayName: "Rolador - RS" },
  { number: 18, cityName: "Segredo", stateUf: "RS", displayName: "Segredo - RS" },
  { number: 19, cityName: "Chuvisca", stateUf: "RS", displayName: "Chuvisca - RS" },
  { number: 20, cityName: "Alecrim", stateUf: "RS", displayName: "Alecrim - RS" },

  // Rio Grande do Norte
  { number: 21, cityName: "Passa e Fica", stateUf: "RN", displayName: "Passa e Fica - RN" },
  { number: 22, cityName: "Venha-Ver", stateUf: "RN", displayName: "Venha-Ver - RN" },
  { number: 23, cityName: "Jardim de Piranhas", stateUf: "RN", displayName: "Jardim de Piranhas - RN" },
  { number: 24, cityName: "Severiano Melo", stateUf: "RN", displayName: "Severiano Melo - RN" },
  { number: 25, cityName: "Pendências", stateUf: "RN", displayName: "Pendências - RN" },
  { number: 26, cityName: "Pureza", stateUf: "RN", displayName: "Pureza - RN" },
  { number: 27, cityName: "Senador Elói de Souza", stateUf: "RN", displayName: "Senador Elói de Souza - RN" },
  { number: 28, cityName: "Doutor Severiano", stateUf: "RN", displayName: "Doutor Severiano - RN" },

  // Minas Gerais
  { number: 29, cityName: "Pintópolis", stateUf: "MG", displayName: "Pintópolis - MG" },
  { number: 30, cityName: "Passa Vinte", stateUf: "MG", displayName: "Passa Vinte - MG" },
  { number: 31, cityName: "Sem-Peixe", stateUf: "MG", displayName: "Sem-Peixe - MG" },
  { number: 32, cityName: "Pimenta", stateUf: "MG", displayName: "Pimenta - MG" },
  { number: 33, cityName: "Abre-Campo", stateUf: "MG", displayName: "Abre-Campo - MG" },
  { number: 34, cityName: "Bom Jesus do Galho", stateUf: "MG", displayName: "Bom Jesus do Galho - MG" },
  { number: 35, cityName: "Morro da Garça", stateUf: "MG", displayName: "Morro da Garça - MG" },
  { number: 36, cityName: "Carrancas", stateUf: "MG", displayName: "Carrancas - MG" },
  { number: 37, cityName: "Marmelópolis", stateUf: "MG", displayName: "Marmelópolis - MG" },
  { number: 38, cityName: "Moeda", stateUf: "MG", displayName: "Moeda - MG" },
  { number: 39, cityName: "Resplendor", stateUf: "MG", displayName: "Resplendor - MG" },
  { number: 40, cityName: "Carangola", stateUf: "MG", displayName: "Carangola - MG" },
  { number: 41, cityName: "Lambari", stateUf: "MG", displayName: "Lambari - MG" },
  { number: 42, cityName: "Vargem Bonita", stateUf: "MG", displayName: "Vargem Bonita - MG" },
  { number: 43, cityName: "Catas Altas", stateUf: "MG", displayName: "Catas Altas - MG" },
  { number: 44, cityName: "Pequi", stateUf: "MG", displayName: "Pequi - MG" },
  { number: 45, cityName: "Senador Firmino", stateUf: "MG", displayName: "Senador Firmino - MG" },
  { number: 46, cityName: "Cordisburgo", stateUf: "MG", displayName: "Cordisburgo - MG" },
  { number: 47, cityName: "Paiva", stateUf: "MG", displayName: "Paiva - MG" },

  // Bahia
  { number: 48, cityName: "Xique-Xique", stateUf: "BA", displayName: "Xique-Xique - BA" },
  { number: 49, cityName: "Muquém do São Francisco", stateUf: "BA", displayName: "Muquém do São Francisco - BA" },
  { number: 50, cityName: "Ipirá", stateUf: "BA", displayName: "Ipirá - BA" },
  { number: 51, cityName: "Pintadas", stateUf: "BA", displayName: "Pintadas - BA" },
  { number: 52, cityName: "Pau Brasil", stateUf: "BA", displayName: "Pau Brasil - BA" },
  { number: 53, cityName: "Gandu", stateUf: "BA", displayName: "Gandu - BA" },
  { number: 54, cityName: "Mutuípe", stateUf: "BA", displayName: "Mutuípe - BA" },
  { number: 55, cityName: "Brotas de Macaúbas", stateUf: "BA", displayName: "Brotas de Macaúbas - BA" },
  { number: 56, cityName: "Antas", stateUf: "BA", displayName: "Antas - BA" },
  { number: 57, cityName: "Baianópolis", stateUf: "BA", displayName: "Baianópolis - BA" },
  { number: 58, cityName: "Cravolândia", stateUf: "BA", displayName: "Cravolândia - BA" },
  { number: 59, cityName: "Érico Cardoso", stateUf: "BA", displayName: "Érico Cardoso - BA" },
  { number: 60, cityName: "Gongogi", stateUf: "BA", displayName: "Gongogi - BA" },
  { number: 61, cityName: "Macarani", stateUf: "BA", displayName: "Macarani - BA" },
  { number: 62, cityName: "Piritiba", stateUf: "BA", displayName: "Piritiba - BA" },
  { number: 63, cityName: "Várzea do Poço", stateUf: "BA", displayName: "Várzea do Poço - BA" },
  { number: 64, cityName: "América Dourada", stateUf: "BA", displayName: "América Dourada - BA" },
  { number: 65, cityName: "Bonito", stateUf: "BA", displayName: "Bonito - BA" },

  // Paraná
  { number: 66, cityName: "Rolândia", stateUf: "PR", displayName: "Rolândia - PR" },
  { number: 67, cityName: "Califórnia", stateUf: "PR", displayName: "Califórnia - PR" },
  { number: 68, cityName: "Perobal", stateUf: "PR", displayName: "Perobal - PR" },
  { number: 69, cityName: "Ampére", stateUf: "PR", displayName: "Ampére - PR" },
  { number: 70, cityName: "Pato Branco", stateUf: "PR", displayName: "Pato Branco - PR" },
  { number: 71, cityName: "Doutor Camargo", stateUf: "PR", displayName: "Doutor Camargo - PR" },
  { number: 72, cityName: "Piên", stateUf: "PR", displayName: "Piên - PR" },
  { number: 73, cityName: "Tomazina", stateUf: "PR", displayName: "Tomazina - PR" },
  { number: 74, cityName: "Faxinal", stateUf: "PR", displayName: "Faxinal - PR" },
  { number: 75, cityName: "Flor da Serra do Sul", stateUf: "PR", displayName: "Flor da Serra do Sul - PR" },
  { number: 76, cityName: "Quarto Centenário", stateUf: "PR", displayName: "Quarto Centenário - PR" },
  { number: 77, cityName: "Jussara", stateUf: "PR", displayName: "Jussara - PR" },

  // São Paulo
  { number: 78, cityName: "Bofete", stateUf: "SP", displayName: "Bofete - SP" },
  { number: 79, cityName: "Potirendaba", stateUf: "SP", displayName: "Potirendaba - SP" },
  { number: 80, cityName: "Borborema", stateUf: "SP", displayName: "Borborema - SP" },
  { number: 81, cityName: "Quintana", stateUf: "SP", displayName: "Quintana - SP" },
  { number: 82, cityName: "Taquarivaí", stateUf: "SP", displayName: "Taquarivaí - SP" },
  { number: 83, cityName: "Rinópolis", stateUf: "SP", displayName: "Rinópolis - SP" },
  { number: 84, cityName: "Motuca", stateUf: "SP", displayName: "Motuca - SP" },
  { number: 85, cityName: "Óleo", stateUf: "SP", displayName: "Óleo - SP" },
  { number: 86, cityName: "Echaporã", stateUf: "SP", displayName: "Echaporã - SP" },
  { number: 87, cityName: "Álvares Florence", stateUf: "SP", displayName: "Álvares Florence - SP" },
  { number: 88, cityName: "Flora Rica", stateUf: "SP", displayName: "Flora Rica - SP" },
  { number: 89, cityName: "Rafard", stateUf: "SP", displayName: "Rafard - SP" },
  { number: 90, cityName: "Tarabai", stateUf: "SP", displayName: "Tarabai - SP" },
  { number: 91, cityName: "Jumirim", stateUf: "SP", displayName: "Jumirim - SP" },
  { number: 92, cityName: "Pracinha", stateUf: "SP", displayName: "Pracinha - SP" },
  { number: 93, cityName: "Ubarana", stateUf: "SP", displayName: "Ubarana - SP" },
  { number: 94, cityName: "Arco-Íris", stateUf: "SP", displayName: "Arco-Íris - SP" },

  // Mato Grosso
  { number: 95, cityName: "Feliz Natal", stateUf: "MT", displayName: "Feliz Natal - MT" },
  { number: 96, cityName: "Sorriso", stateUf: "MT", displayName: "Sorriso - MT" },
  { number: 97, cityName: "Confresa", stateUf: "MT", displayName: "Confresa - MT" },
  { number: 98, cityName: "Castanheira", stateUf: "MT", displayName: "Castanheira - MT" },
  { number: 99, cityName: "Curvelândia", stateUf: "MT", displayName: "Curvelândia - MT" },
  { number: 100, cityName: "Nova Brasilândia", stateUf: "MT", displayName: "Nova Brasilândia - MT" },
  { number: 101, cityName: "Lambari d'Oeste", stateUf: "MT", displayName: "Lambari d'Oeste - MT" },
  { number: 102, cityName: "Alto Boa Vista", stateUf: "MT", displayName: "Alto Boa Vista - MT" },

  // Pernambuco
  { number: 103, cityName: "Solidão", stateUf: "PE", displayName: "Solidão - PE" },
  { number: 104, cityName: "Casinhas", stateUf: "PE", displayName: "Casinhas - PE" },
  { number: 105, cityName: "Chá Grande", stateUf: "PE", displayName: "Chá Grande - PE" },
  { number: 106, cityName: "Lagoa do Carro", stateUf: "PE", displayName: "Lagoa do Carro - PE" },
  { number: 107, cityName: "Panelas", stateUf: "PE", displayName: "Panelas - PE" },
  { number: 108, cityName: "Brejinho", stateUf: "PE", displayName: "Brejinho - PE" },
  { number: 109, cityName: "Buenos Aires", stateUf: "PE", displayName: "Buenos Aires - PE" },
  { number: 110, cityName: "Cupira", stateUf: "PE", displayName: "Cupira - PE" },
  { number: 111, cityName: "Orobó", stateUf: "PE", displayName: "Orobó - PE" },
  { number: 112, cityName: "Tracunhaém", stateUf: "PE", displayName: "Tracunhaém - PE" },
  { number: 113, cityName: "Calumbi", stateUf: "PE", displayName: "Calumbi - PE" },

  // Santa Catarina
  { number: 114, cityName: "Sombrio", stateUf: "SC", displayName: "Sombrio - SC" },
  { number: 115, cityName: "Saudades", stateUf: "SC", displayName: "Saudades - SC" },
  { number: 116, cityName: "Timbó", stateUf: "SC", displayName: "Timbó - SC" },
  { number: 117, cityName: "Witmarsum", stateUf: "SC", displayName: "Witmarsum - SC" },
  { number: 118, cityName: "Rancho Queimado", stateUf: "SC", displayName: "Rancho Queimado - SC" },
  { number: 119, cityName: "Presidente Nereu", stateUf: "SC", displayName: "Presidente Nereu - SC" },
  { number: 120, cityName: "Meleiro", stateUf: "SC", displayName: "Meleiro - SC" },
  { number: 121, cityName: "Abdon Batista", stateUf: "SC", displayName: "Abdon Batista - SC" },
  { number: 122, cityName: "Modelo", stateUf: "SC", displayName: "Modelo - SC" },
  { number: 123, cityName: "Doutor Pedrinho", stateUf: "SC", displayName: "Doutor Pedrinho - SC" },

  // Piauí
  { number: 124, cityName: "Barro Duro", stateUf: "PI", displayName: "Barro Duro - PI" },
  { number: 125, cityName: "Coivaras", stateUf: "PI", displayName: "Coivaras - PI" },
  { number: 126, cityName: "Curimatá", stateUf: "PI", displayName: "Curimatá - PI" },
  { number: 127, cityName: "Cabeceiras do Piauí", stateUf: "PI", displayName: "Cabeceiras do Piauí - PI" },
  { number: 128, cityName: "Passagem Franca do Piauí", stateUf: "PI", displayName: "Passagem Franca do Piauí - PI" },
  { number: 129, cityName: "Currais", stateUf: "PI", displayName: "Currais - PI" },
  { number: 130, cityName: "Morro Cabeça no Tempo", stateUf: "PI", displayName: "Morro Cabeça no Tempo - PI" },
  { number: 131, cityName: "Fartura do Piauí", stateUf: "PI", displayName: "Fartura do Piauí - PI" },
  { number: 132, cityName: "Acauã", stateUf: "PI", displayName: "Acauã - PI" },

  // Maranhão
  { number: 133, cityName: "Arame", stateUf: "MA", displayName: "Arame - MA" },
  { number: 134, cityName: "Feira Nova do Maranhão", stateUf: "MA", displayName: "Feira Nova do Maranhão - MA" },
  { number: 135, cityName: "Primeira Cruz", stateUf: "MA", displayName: "Primeira Cruz - MA" },
  { number: 136, cityName: "Olho d'Água das Cunhãs", stateUf: "MA", displayName: "Olho d'Água das Cunhãs - MA" },
  { number: 137, cityName: "Fortaleza dos Nogueiras", stateUf: "MA", displayName: "Fortaleza dos Nogueiras - MA" },
  { number: 138, cityName: "Godofredo Viana", stateUf: "MA", displayName: "Godofredo Viana - MA" },
  { number: 139, cityName: "Presidente Juscelino", stateUf: "MA", displayName: "Presidente Juscelino - MA" },
  { number: 140, cityName: "Afonso Cunha", stateUf: "MA", displayName: "Afonso Cunha - MA" },
  { number: 141, cityName: "Poção de Pedras", stateUf: "MA", displayName: "Poção de Pedras - MA" },

  // Rio de Janeiro
  { number: 142, cityName: "Varre-Sai", stateUf: "RJ", displayName: "Varre-Sai - RJ" },
  { number: 143, cityName: "Aperibé", stateUf: "RJ", displayName: "Aperibé - RJ" },
  { number: 144, cityName: "Porciúncula", stateUf: "RJ", displayName: "Porciúncula - RJ" },
  { number: 145, cityName: "Trajano de Moraes", stateUf: "RJ", displayName: "Trajano de Moraes - RJ" },
  { number: 146, cityName: "Cambuci", stateUf: "RJ", displayName: "Cambuci - RJ" },
  { number: 147, cityName: "Duas Barras", stateUf: "RJ", displayName: "Duas Barras - RJ" },
  { number: 148, cityName: "Comendador Levy Gasparian", stateUf: "RJ", displayName: "Comendador Levy Gasparian - RJ" },

  // Paraíba
  { number: 149, cityName: "Curral de Cima", stateUf: "PB", displayName: "Curral de Cima - PB" },
  { number: 150, cityName: "Coxixola", stateUf: "PB", displayName: "Coxixola - PB" },
  { number: 151, cityName: "Mãe d'Água", stateUf: "PB", displayName: "Mãe d'Água - PB" },
  { number: 152, cityName: "Vista Serrana", stateUf: "PB", displayName: "Vista Serrana - PB" },
  { number: 153, cityName: "Olho d'Água", stateUf: "PB", displayName: "Olho d'Água - PB" },
  { number: 154, cityName: "Quixaba", stateUf: "PB", displayName: "Quixaba - PB" },
  { number: 155, cityName: "Cacimba de Dentro", stateUf: "PB", displayName: "Cacimba de Dentro - PB" },
  { number: 156, cityName: "Zabelê", stateUf: "PB", displayName: "Zabelê - PB" },

  // Tocantins
  { number: 157, cityName: "Recursolândia", stateUf: "TO", displayName: "Recursolândia - TO" },
  { number: 158, cityName: "Lagoa da Confusão", stateUf: "TO", displayName: "Lagoa da Confusão - TO" },
  { number: 159, cityName: "Abreulândia", stateUf: "TO", displayName: "Abreulândia - TO" },
  { number: 160, cityName: "Tupirama", stateUf: "TO", displayName: "Tupirama - TO" },
  { number: 161, cityName: "Pugmil", stateUf: "TO", displayName: "Pugmil - TO" },
  { number: 162, cityName: "Nova Olinda", stateUf: "TO", displayName: "Nova Olinda - TO" },
  { number: 163, cityName: "Combinado", stateUf: "TO", displayName: "Combinado - TO" },
  { number: 164, cityName: "Carrasco Bonito", stateUf: "TO", displayName: "Carrasco Bonito - TO" },

  // Goiás
  { number: 165, cityName: "Morrinhos", stateUf: "GO", displayName: "Morrinhos - GO" },
  { number: 166, cityName: "Trombas", stateUf: "GO", displayName: "Trombas - GO" },
  { number: 167, cityName: "Faina", stateUf: "GO", displayName: "Faina - GO" },
  { number: 168, cityName: "Aloândia", stateUf: "GO", displayName: "Aloândia - GO" },
  { number: 169, cityName: "Damolândia", stateUf: "GO", displayName: "Damolândia - GO" },
  { number: 170, cityName: "Mambaí", stateUf: "GO", displayName: "Mambaí - GO" },
  { number: 171, cityName: "Nova Roma", stateUf: "GO", displayName: "Nova Roma - GO" },
  { number: 172, cityName: "Cocalzinho de Goiás", stateUf: "GO", displayName: "Cocalzinho de Goiás - GO" },
  { number: 173, cityName: "Simolândia", stateUf: "GO", displayName: "Simolândia - GO" },

  // Rondônia
  { number: 174, cityName: "Cabixi", stateUf: "RO", displayName: "Cabixi - RO" },
  { number: 175, cityName: "Cerejeiras", stateUf: "RO", displayName: "Cerejeiras - RO" },
  { number: 176, cityName: "Parecis", stateUf: "RO", displayName: "Parecis - RO" },
  { number: 177, cityName: "Teixeirópolis", stateUf: "RO", displayName: "Teixeirópolis - RO" },
  { number: 178, cityName: "Pimenteiras do Oeste", stateUf: "RO", displayName: "Pimenteiras do Oeste - RO" },
  { number: 179, cityName: "Ministro Andreazza", stateUf: "RO", displayName: "Ministro Andreazza - RO" },

  // Pará
  { number: 180, cityName: "Curralinho", stateUf: "PA", displayName: "Curralinho - PA" },
  { number: 181, cityName: "Chaves", stateUf: "PA", displayName: "Chaves - PA" },
  { number: 182, cityName: "Moju", stateUf: "PA", displayName: "Moju - PA" },
  { number: 183, cityName: "Placas", stateUf: "PA", displayName: "Placas - PA" },
  { number: 184, cityName: "Vigia", stateUf: "PA", displayName: "Vigia - PA" },
  { number: 185, cityName: "Bagre", stateUf: "PA", displayName: "Bagre - PA" },
  { number: 186, cityName: "Faro", stateUf: "PA", displayName: "Faro - PA" },
  { number: 187, cityName: "Terra Santa", stateUf: "PA", displayName: "Terra Santa - PA" },

  // Espírito Santo
  { number: 188, cityName: "Dores do Rio Preto", stateUf: "ES", displayName: "Dores do Rio Preto - ES" },
  { number: 189, cityName: "Apiacá", stateUf: "ES", displayName: "Apiacá - ES" },
  { number: 190, cityName: "Jerônimo Monteiro", stateUf: "ES", displayName: "Jerônimo Monteiro - ES" },
  { number: 191, cityName: "Mimoso do Sul", stateUf: "ES", displayName: "Mimoso do Sul - ES" },
  { number: 192, cityName: "Ponto Belo", stateUf: "ES", displayName: "Ponto Belo - ES" },

  // Mato Grosso do Sul
  { number: 193, cityName: "Figueirão", stateUf: "MS", displayName: "Figueirão - MS" },
  { number: 194, cityName: "Rochedo", stateUf: "MS", displayName: "Rochedo - MS" },
  { number: 195, cityName: "Bodoquena", stateUf: "MS", displayName: "Bodoquena - MS" },
  { number: 196, cityName: "Corguinho", stateUf: "MS", displayName: "Corguinho - MS" },

  // Sergipe, Amapá, Amazonas e Roraima
  { number: 197, cityName: "Malhador", stateUf: "SE", displayName: "Malhador - SE" },
  { number: 198, cityName: "Canhoba", stateUf: "SE", displayName: "Canhoba - SE" },
  { number: 199, cityName: "Tartarugalzinho", stateUf: "AP", displayName: "Tartarugalzinho - AP" },
  { number: 200, cityName: "Uiramutã", stateUf: "RR", displayName: "Uiramutã - RR" }
];

async function main() {
  console.log('--- Iniciando Semeio do Banco de Dados ---');

  // 1. Criar Tenant padrão
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'rifa-oficial' },
    update: {},
    create: {
      slug: 'rifa-oficial',
      name: 'Rifas Brasil Oficial',
    },
  });
  console.log(`Tenant verificado: ${tenant.name} (${tenant.id})`);

  // 2. Senhas
  const superPassword = await bcrypt.hash('SuperAdmin@2026', 10);
  const adminPassword = await bcrypt.hash('Admin@2026', 10);
  const wilterPassword = await bcrypt.hash('Wpp@150041', 10);

  // 3. Administrador Geral (Wilter Porto)
  const superadminGeral = await prisma.user.upsert({
    where: { email: 'wilter.porto@gmail.com' },
    update: {
      name: 'Wilter Porto',
      password: wilterPassword,
      role: 'SUPERADMIN',
    },
    create: {
      name: 'Wilter Porto',
      email: 'wilter.porto@gmail.com',
      password: wilterPassword,
      role: 'SUPERADMIN',
      lastLoginAt: new Date(),
    },
  });
  console.log(`Administrador Geral verificado: ${superadminGeral.email} (${superadminGeral.name})`);

  // 3.1. Superadmin Padrão
  const superadmin = await prisma.user.upsert({
    where: { email: 'superadmin@rifa.com.br' },
    update: {},
    create: {
      name: 'Super Administrador',
      email: 'superadmin@rifa.com.br',
      password: superPassword,
      role: 'SUPERADMIN',
      lastLoginAt: new Date(Date.now() - 3600000 * 2),
    },
  });

  // 4. Admin do Tenant
  const admin = await prisma.user.upsert({
    where: { email: 'admin@rifa.com.br' },
    update: {},
    create: {
      tenantId: tenant.id,
      name: 'Carlos Oliveira',
      email: 'admin@rifa.com.br',
      password: adminPassword,
      role: 'ADMIN',
      lastLoginAt: new Date(Date.now() - 3600000 * 5),
    },
  });

  // 5. Rifa das 200 Cidades
  let rifa = await prisma.rifa.findFirst({
    where: { tenantId: tenant.id, title: 'Grande Rifa das Cidades Brasileiras' },
  });

  if (!rifa) {
    rifa = await prisma.rifa.create({
      data: {
        tenantId: tenant.id,
        title: 'Grande Rifa das Cidades Brasileiras',
        description:
          'Participe da maior rifa temática com 200 cidades curiosas e inusitadas de todo o Brasil! Por apenas R$ 20,00 por nome, você escolhe suas cidades favoritas, anexa seu comprovante PIX e concorre a 4 prêmios incríveis!',
        price: 20.00,
        totalNumbers: 200,
        ticketType: 'NOMES',
        namingTheme: 'CIDADES_DIFERENTES_BRASIL',
        totalPrizes: 4,
        status: 'ATIVA',
        pixKey: 'rifa.oficial.brasil@pix.com.br',
        pixType: 'EMAIL',
        pixName: 'Rifa Cidades Brasileiras Oficial',
        pixCity: 'São Paulo',
      },
    });
  } else {
    await prisma.rifa.update({
      where: { id: rifa.id },
      data: {
        ticketType: 'NOMES',
        namingTheme: 'CIDADES_DIFERENTES_BRASIL',
        totalPrizes: 4,
      },
    });
  }

  // 6. Criar ou Atualizar os 4 Prêmios
  const prizeCount = await prisma.prize.count({ where: { rifaId: rifa.id } });
  if (prizeCount === 0) {
    const prizes = [
      {
        position: 1,
        title: '1º Prêmio: Moto Honda CG 160 Titan 0km',
        description: 'Moto 0km com documentação paga ou R$ 16.000,00 no PIX imediato.',
        value: 16000.0,
        imageUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=600&auto=format&fit=crop&q=80',
      },
      {
        position: 2,
        title: '2º Prêmio: Apple iPhone 16 Pro 256GB',
        description: 'iPhone 16 Pro Lacrado com NF e garantia Apple de 1 ano ou R$ 8.000,00 no PIX.',
        value: 8000.0,
        imageUrl: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=600&auto=format&fit=crop&q=80',
      },
      {
        position: 3,
        title: '3º Prêmio: Smart TV 65" 4K UHD + Soundbar',
        description: 'Smart TV 65 polegadas 4K HDR com soundbar bluetooth ou R$ 4.000,00 no PIX.',
        value: 4000.0,
        imageUrl: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=600&auto=format&fit=crop&q=80',
      },
      {
        position: 4,
        title: '4º Prêmio: R$ 2.000,00 no PIX',
        description: 'Dinheiro na conta na mesma hora do sorteio via chave PIX do ganhador.',
        value: 2000.0,
        imageUrl: 'https://images.unsplash.com/photo-1580519542036-c47de6196ba5?w=600&auto=format&fit=crop&q=80',
      },
    ];

    for (const p of prizes) {
      await prisma.prize.create({
        data: {
          rifaId: rifa.id,
          ...p,
        },
      });
    }
    console.log('4 Prêmios configurados com sucesso!');
  }

  // 7. Atualizar as 200 Cidades Curiosas e Desconhecidas (Upsert em massa)
  console.log('Atualizando os 200 nomes com cidades curiosas (Quebrangulo, Jacaré dos Homens, Marimbondo, etc.)...');
  for (const c of CITIES) {
    await prisma.bilhete.upsert({
      where: {
        rifaId_number: {
          rifaId: rifa.id,
          number: c.number,
        },
      },
      update: {
        cityName: c.cityName,
        stateUf: c.stateUf,
        displayName: c.displayName,
      },
      create: {
        rifaId: rifa.id,
        number: c.number,
        cityName: c.cityName,
        stateUf: c.stateUf,
        displayName: c.displayName,
        status: 'DISPONIVEL',
      },
    });
  }
  console.log(`200 Nomes de cidades atualizados com sucesso!`);

  // 8. Log de Auditoria
  await prisma.auditLog.create({
    data: {
      tenantId: tenant.id,
      userId: superadmin.id,
      userName: superadmin.name,
      userEmail: superadmin.email,
      action: 'EDICAO',
      entity: 'Rifa',
      entityId: rifa.id,
      details: JSON.stringify({
        message: 'Nomes das 200 cidades atualizados para cidades inusitadas e desconhecidas (Quebrangulo, Jacaré dos Homens, Marimbondo, etc.).',
        totalNumbers: 200,
      }),
    },
  });

  console.log('--- Semeio concluído com sucesso! ---');
}

main()
  .catch((e) => {
    console.error('Erro durante o semeio:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
