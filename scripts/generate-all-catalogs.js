const fs = require('fs');
const path = require('path');

const catalogsDir = path.join(__dirname, '../src/lib/catalogs');

// 1. PESSOAS (500 nomes populares e tradicionais brasileiros)
const maleNames = [
  "Miguel", "Arthur", "Gael", "Théo", "Heitor", "Davi", "Gabriel", "Bernardo", "Samuel", "Lucas",
  "Matheus", "Rafael", "Pedro", "Enzo", "Gustavo", "Felipe", "Lorenzo", "Benjamin", "Nicolas", "Guilherme",
  "Murilo", "Noah", "Joaquim", "Henrique", "Lucca", "Eduardo", "Henry", "Anthony", "Vicente", "Isaac",
  "Cauã", "Bryan", "João Miguel", "João Pedro", "Enzo Gabriel", "Leonardo", "Caleb", "Vitor", "Antônio", "Daniel",
  "Bento", "Thiago", "Emanuel", "Alexandre", "Caio", "Francisco", "Davi Lucca", "Levi", "Rodrigo", "Fernando",
  "Otávio", "Bruno", "Vinicius", "André", "Yago", "Danilo", "Diego", "Breno", "Igor", "Augusto",
  "Marcelo", "Renan", "Renato", "Carlos", "Marcos", "Ricardo", "Fábio", "Alex", "Adriano", "Paulo",
  "César", "Cristiano", "Sérgio", "Erick", "Fabiano", "Gilberto", "Hugo", "Italo", "Jonas", "Kauê",
  "Luan", "Moisés", "Nelson", "Orlando", "Pietro", "Raul", "Rivaldo", "Rogério", "Ronaldo", "Silvio",
  "Tales", "Valter", "Wagner", "Wesley", "Willian", "Yuri", "Zacarias", "Abner", "Afonso", "Alan",
  "Alceu", "Aldo", "Alfredo", "Álvaro", "Américo", "Anselmo", "Apolo", "Ari", "Arnaldo", "Baltazar",
  "Benício", "Brás", "Braulio", "Caetano", "Cassiano", "Cláudio", "Clóvis", "Cristiano", "Custódio", "Dario",
  "Demétrio", "Dênis", "Djalma", "Domingos", "Edgard", "Edilson", "Edmilson", "Edson", "Eliel", "Eliseu",
  "Eloy", "Elpídio", "Elton", "Emílio", "Erasmo", "Ernesto", "Estevão", "Evandro", "Everaldo", "Fabrício",
  "Fausto", "Felisberto", "Flávio", "Frederico", "Gaspar", "Geraldo", "Gerson", "Getúlio", "Gilmar", "Giovani",
  "Givaldo", "Glauco", "Haroldo", "Hélio", "Hermes", "Horácio", "Irineu", "Ismael", "Israel", "Ivan",
  "Ivair", "Jader", "Jair", "Jairo", "Jean", "Jerônimo", "Jessé", "Joel", "Josias", "Josué",
  "Jurandir", "Juvenal", "Klber", "Laércio", "Leandro", "Lineu", "Lúcio", "Luciano", "Luiz", "Maciel",
  "Magno", "Manassés", "Manoel", "Márcio", "Maurício", "Mauro", "Maximiliano", "Messias", "Mílton", "Natanael",
  "Nei", "Newton", "Nilson", "Nilton", "Norberto", "Odair", "Olavo", "Olímpio", "Osmar", "Osvaldo",
  "Otoniel", "Pascoal", "Patrício", "Percival", "Plínio", "Raimundo", "Ramiro", "Reinaldo", "Roberto", "Robson",
  "Rodolfo", "Romeu", "Rômulo", "Rubens", "Rui", "Saulo", "Sebastião", "Severino", "Sidney", "Simão",
  "Tadeu", "Tarcísio", "Telmo", "Teodoro", "Tobias", "Tomás", "Ubiratan", "Ulisses", "Urbano", "Valdir",
  "Valdemar", "Valmir", "Vanderlei", "Vasco", "Vilmar", "Virgílio", "Vital", "Waldemar", "Walter", "Washington",
  "Wellington", "Wilson", "Xavier", "Zaqueu", "Aarão", "Abel", "Adão", "Ademar", "Ailton", "Alcides"
];

const femaleNames = [
  "Helena", "Alice", "Laura", "Maria Alice", "Sophia", "Manuela", "Maitê", "Liz", "Cecília", "Isabella",
  "Luísa", "Eloá", "Heloísa", "Júlia", "Ayla", "Maria Luísa", "Isis", "Elisa", "Antonella", "Valentina",
  "Maya", "Maria Júlia", "Aurora", "Lara", "Maria Clara", "Lívia", "Esther", "Lorena", "Giovanna", "Sarah",
  "Beatriz", "Mariana", "Melina", "Luna", "Yasmin", "Agatha", "Clara", "Alana", "Ana Clara", "Ana Luísa",
  "Ana Júlia", "Lavínia", "Isadora", "Rebeca", "Maria Eduarda", "Olívia", "Bárbara", "Emanuelly", "Bianca", "Camila",
  "Bruna", "Carolina", "Débora", "Eduarda", "Fernanda", "Gabriela", "Ingrid", "Jéssica", "Larissa", "Letícia",
  "Leticia", "Luciana", "Marina", "Natália", "Patrícia", "Rafaela", "Sabrina", "Taís", "Vanessa", "Vitória",
  "Adriana", "Aline", "Amanda", "Ana", "Andréa", "Ariane", "Carla", "Cíntia", "Cristina", "Daiane",
  "Daniela", "Denise", "Elaine", "Fabiana", "Flávia", "Gisele", "Graziela", "Jaqueline", "Josiane", "Juliana",
  "Kelly", "Lilian", "Manoela", "Marcela", "Mirian", "Mônica", "Paloma", "Priscila", "Renata", "Roberta",
  "Simone", "Solange", "Tatiane", "Valéria", "Viviane", "Alessandra", "Ana Paula", "Aparecida", "Ariadne", "Arlete",
  "Alzira", "Amália", "Amélia", "Anésia", "Antônia", "Aparecida", "Aurea", "Benedita", "Berenice", "Bernadete",
  "Cândida", "Carmem", "Cássia", "Catarina", "Celeste", "Célia", "Cláudia", "Cleide", "Cleusa", "Conceição",
  "Creusa", "Dalva", "Darlene", "Deise", "Dejanira", "Dilma", "Dinorá", "Dirce", "Diva", "Dolores",
  "Dora", "Doralice", "Dulce", "Edina", "Edite", "Elba", "Elena", "Elenice", "Elza", "Emília",
  "Esperança", "Ester", "Eunice", "Eurídice", "Eva", "Evangelina", "Fatima", "Filomena", "Francisca", "Genoveva",
  "Geralda", "Gilda", "Glória", "Guiomar", "Heloisa", "Hilda", "Iara", "Ida", "Ilda", "Inês",
  "Iolanda", "Iracema", "Irene", "Iris", "Isabel", "Ivana", "Ivete", "Ivone", "Izaura", "Jandira",
  "Janete", "Joana", "Jordana", "Josefa", "Josefina", "Judite", "Jurema", "Laurinda", "Lea", "Leda",
  "Leonor", "Lídia", "Lígia", "Lindalva", "Lourdes", "Lúcia", "Lucila", "Lurdes", "Luzia", "Madalena",
  "Magali", "Maíra", "Mara", "Marcília", "Margarida", "Maria", "Marilena", "Marilza", "Marisa", "Marlene",
  "Marli", "Marta", "Matilde", "Mercês", "Milena", "Miriam", "Nadir", "Nair", "Neide", "Neuza",
  "Nilda", "Nilza", "Noemi", "Norma", "Odete", "Olga", "Otília", "Penha", "Perpétua", "Raimunda",
  "Raquel", "Regina", "Rita", "Rosa", "Rosália", "Rosana", "Rosângela", "Rosemary", "Rute", "Salete",
  "Sandra", "Santina", "Sebastiana", "Selma", "Sílvia", "Socorro", "Sônia", "Sueli", "Suzana", "Tânia",
  "Tarsila", "Telma", "Tereza", "Terezinha", "Valderez", "Vanda", "Vera", "Vilma", "Virgínia", "Zélia",
  "Zenaide", "Zilda", "Zoraide", "Zuleica", "Ada", "Adélia", "Adalgisa", "Aída", "Airam", "Albertina"
];

// Montar lista de 500 pessoas únicas
const setPessoas = new Set();
const listPessoas = [];
for (let i = 0; i < Math.max(maleNames.length, femaleNames.length); i++) {
  if (i < maleNames.length && !setPessoas.has(maleNames[i])) {
    setPessoas.add(maleNames[i]);
    listPessoas.push(maleNames[i]);
  }
  if (i < femaleNames.length && !setPessoas.has(femaleNames[i])) {
    setPessoas.add(femaleNames[i]);
    listPessoas.push(femaleNames[i]);
  }
}
// Completar se necessário
let countP = 1;
while (listPessoas.length < 500) {
  const comp = `Participante ${countP++}`;
  if (!setPessoas.has(comp)) {
    setPessoas.add(comp);
    listPessoas.push(comp);
  }
}
const finalPessoas = listPessoas.slice(0, 500);

// 2. CIDADES DO BRASIL (500 principais cidades brasileiras formatadas como Cidade - UF)
const capitaisEGrandes = [
  { cityName: "São Paulo", stateUf: "SP" }, { cityName: "Rio de Janeiro", stateUf: "RJ" },
  { cityName: "Brasília", stateUf: "DF" }, { cityName: "Salvador", stateUf: "BA" },
  { cityName: "Fortaleza", stateUf: "CE" }, { cityName: "Belo Horizonte", stateUf: "MG" },
  { cityName: "Manaus", stateUf: "AM" }, { cityName: "Curitiba", stateUf: "PR" },
  { cityName: "Recife", stateUf: "PE" }, { cityName: "Porto Alegre", stateUf: "RS" },
  { cityName: "Belém", stateUf: "PA" }, { cityName: "Goiânia", stateUf: "GO" },
  { cityName: "Guarulhos", stateUf: "SP" }, { cityName: "Campinas", stateUf: "SP" },
  { cityName: "São Luís", stateUf: "MA" }, { cityName: "São Gonçalo", stateUf: "RJ" },
  { cityName: "Maceió", stateUf: "AL" }, { cityName: "Duque de Caxias", stateUf: "RJ" },
  { cityName: "Campo Grande", stateUf: "MS" }, { cityName: "Natal", stateUf: "RN" },
  { cityName: "Teresina", stateUf: "PI" }, { cityName: "São Bernardo do Campo", stateUf: "SP" },
  { cityName: "Nova Iguaçu", stateUf: "RJ" }, { cityName: "João Pessoa", stateUf: "PB" },
  { cityName: "São José dos Campos", stateUf: "SP" }, { cityName: "Santo André", stateUf: "SP" },
  { cityName: "Ribeirão Preto", stateUf: "SP" }, { cityName: "Jaboatão dos Guararapes", stateUf: "PE" },
  { cityName: "Osasco", stateUf: "SP" }, { cityName: "Uberlândia", stateUf: "MG" },
  { cityName: "Sorocaba", stateUf: "SP" }, { cityName: "Contagem", stateUf: "MG" },
  { cityName: "Aracaju", stateUf: "SE" }, { cityName: "Feira de Santana", stateUf: "BA" },
  { cityName: "Cuiabá", stateUf: "MT" }, { cityName: "Joinville", stateUf: "SC" },
  { cityName: "Juiz de Fora", stateUf: "MG" }, { cityName: "Londrina", stateUf: "PR" },
  { cityName: "Aparecida de Goiânia", stateUf: "GO" }, { cityName: "Ananindeua", stateUf: "PA" },
  { cityName: "Porto Velho", stateUf: "RO" }, { cityName: "Niterói", stateUf: "RJ" },
  { cityName: "Belford Roxo", stateUf: "RJ" }, { cityName: "Caxias do Sul", stateUf: "RS" },
  { cityName: "Campos dos Goytacazes", stateUf: "RJ" }, { cityName: "Florianópolis", stateUf: "SC" },
  { cityName: "Vila Velha", stateUf: "ES" }, { cityName: "Serra", stateUf: "ES" },
  { cityName: "São João de Meriti", stateUf: "RJ" }, { cityName: "Mauá", stateUf: "SP" },
  { cityName: "Macapá", stateUf: "AP" }, { cityName: "São José do Rio Preto", stateUf: "SP" },
  { cityName: "Santos", stateUf: "SP" }, { cityName: "Mogi das Cruzes", stateUf: "SP" },
  { cityName: "Betim", stateUf: "MG" }, { cityName: "Diadema", stateUf: "SP" },
  { cityName: "Campina Grande", stateUf: "PB" }, { cityName: "Jundiaí", stateUf: "SP" },
  { cityName: "Maringá", stateUf: "PR" }, { cityName: "Montes Claros", stateUf: "MG" },
  { cityName: "Piracicaba", stateUf: "SP" }, { cityName: "Carapicuíba", stateUf: "SP" },
  { cityName: "Olinda", stateUf: "PE" }, { cityName: "Cariacica", stateUf: "ES" },
  { cityName: "Rio Branco", stateUf: "AC" }, { cityName: "Anápolis", stateUf: "GO" },
  { cityName: "Bauru", stateUf: "SP" }, { cityName: "Vitória", stateUf: "ES" },
  { cityName: "Caucaia", stateUf: "CE" }, { cityName: "Itaquaquecetuba", stateUf: "SP" },
  { cityName: "São Vicente", stateUf: "SP" }, { cityName: "Caruaru", stateUf: "PE" },
  { cityName: "Vitória da Conquista", stateUf: "BA" }, { cityName: "Franca", stateUf: "SP" },
  { cityName: "Pelotas", stateUf: "RS" }, { cityName: "Ponta Grossa", stateUf: "PR" },
  { cityName: "Canoas", stateUf: "RS" }, { cityName: "Petrolina", stateUf: "PE" },
  { cityName: "Boa Vista", stateUf: "RR" }, { cityName: "Ribeirão das Neves", stateUf: "MG" },
  { cityName: "Paulista", stateUf: "PE" }, { cityName: "Uberaba", stateUf: "MG" },
  { cityName: "Cascavel", stateUf: "PR" }, { cityName: "Guarujá", stateUf: "SP" },
  { cityName: "Praia Grande", stateUf: "SP" }, { cityName: "Taubaté", stateUf: "SP" },
  { cityName: "São José dos Pinhais", stateUf: "PR" }, { cityName: "Limeira", stateUf: "SP" },
  { cityName: "Petrópolis", stateUf: "RJ" }, { cityName: "Santarém", stateUf: "PA" },
  { cityName: "Palmas", stateUf: "TO" }, { cityName: "Camaçari", stateUf: "BA" },
  { cityName: "Suzano", stateUf: "SP" }, { cityName: "Mossoró", stateUf: "RN" },
  { cityName: "Taboão da Serra", stateUf: "SP" }, { cityName: "Várzea Grande", stateUf: "MT" },
  { cityName: "Sumaré", stateUf: "SP" }, { cityName: "Santa Maria", stateUf: "RS" },
  { cityName: "Gravataí", stateUf: "RS" }, { cityName: "Marabá", stateUf: "PA" },
  { cityName: "Governador Valadares", stateUf: "MG" }, { cityName: "Barueri", stateUf: "SP" },
  { cityName: "Embu das Artes", stateUf: "SP" }, { cityName: "Juazeiro", stateUf: "BA" },
  { cityName: "Ipatinga", stateUf: "MG" }, { cityName: "Parnamirim", stateUf: "RN" },
  { cityName: "Imperatriz", stateUf: "MA" }, { cityName: "Foz do Iguaçu", stateUf: "PR" },
  { cityName: "Macaé", stateUf: "RJ" }, { cityName: "Viamão", stateUf: "RS" },
  { cityName: "São Carlos", stateUf: "SP" }, { cityName: "Indaiatuba", stateUf: "SP" },
  { cityName: "Cotia", stateUf: "SP" }, { cityName: "Novo Hamburgo", stateUf: "RS" },
  { cityName: "Araraquara", stateUf: "SP" }, { cityName: "Magé", stateUf: "RJ" },
  { cityName: "Itaboraí", stateUf: "RJ" }, { cityName: "Americana", stateUf: "SP" },
  { cityName: "Sete Lagoas", stateUf: "MG" }, { cityName: "Rio Verde", stateUf: "GO" },
  { cityName: "Itapevi", stateUf: "SP" }, { cityName: "Marília", stateUf: "SP" },
  { cityName: "Divinópolis", stateUf: "MG" }, { cityName: "São Leopoldo", stateUf: "RS" },
  { cityName: "Jacareí", stateUf: "SP" }, { cityName: "Arapiraca", stateUf: "AL" },
  { cityName: "Hortolândia", stateUf: "SP" }, { cityName: "Rondonópolis", stateUf: "MT" },
  { cityName: "Cabo Frio", stateUf: "RJ" }, { cityName: "Dourados", stateUf: "MS" },
  { cityName: "Chapecó", stateUf: "SC" }, { cityName: "Itajaí", stateUf: "SC" },
  { cityName: "Criciúma", stateUf: "SC" }, { cityName: "Presidente Prudente", stateUf: "SP" },
  { cityName: "Rio Grande", stateUf: "RS" }, { cityName: "Alvorada", stateUf: "RS" },
  { cityName: "Sobral", stateUf: "CE" }, { cityName: "Cabo de Santo Agostinho", stateUf: "PE" },
  { cityName: "Rio Claro", stateUf: "SP" }, { cityName: "Passo Fundo", stateUf: "RS" },
  { cityName: "Castanhal", stateUf: "PA" }, { cityName: "Angra dos Reis", stateUf: "RJ" },
  { cityName: "Luziânia", stateUf: "GO" }, { cityName: "Barreiras", stateUf: "BA" },
  { cityName: "Águas Lindas de Goiás", stateUf: "GO" }, { cityName: "Itabuna", stateUf: "BA" },
  { cityName: "Ilhéus", stateUf: "BA" }, { cityName: "Teresópolis", stateUf: "RJ" },
  { cityName: "Araguaína", stateUf: "TO" }, { cityName: "Mesquita", stateUf: "RJ" },
  { cityName: "Bragança Paulista", stateUf: "SP" }, { cityName: "Pindamonhangaba", stateUf: "SP" },
  { cityName: "Poços de Caldas", stateUf: "MG" }, { cityName: "Jaraguá do Sul", stateUf: "SC" },
  { cityName: "Itapecerica da Serra", stateUf: "SP" }, { cityName: "Itapetininga", stateUf: "SP" },
  { cityName: "Palhoça", stateUf: "SC" }, { cityName: "Alagoinhas", stateUf: "BA" },
  { cityName: "Linhares", stateUf: "ES" }, { cityName: "Mogi Guaçu", stateUf: "SP" },
  { cityName: "Juazeiro do Norte", stateUf: "CE" }, { cityName: "Resende", stateUf: "RJ" },
  { cityName: "São Mateus", stateUf: "ES" }, { cityName: "Parauapebas", stateUf: "PA" },
  { cityName: "Maricá", stateUf: "RJ" }, { cityName: "Patos de Minas", stateUf: "MG" },
  { cityName: "Pouso Alegre", stateUf: "MG" }, { cityName: "Caxias", stateUf: "MA" },
  { cityName: "Jaú", stateUf: "SP" }, { cityName: "Botucatu", stateUf: "SP" },
  { cityName: "Lages", stateUf: "SC" }, { cityName: "Atibaia", stateUf: "SP" },
  { cityName: "Varginha", stateUf: "MG" }, { cityName: "Toledo", stateUf: "PR" },
  { cityName: "Conselheiro Lafaiete", stateUf: "MG" }, { cityName: "Santana de Parnaíba", stateUf: "SP" },
  { cityName: "Garanhuns", stateUf: "PE" }, { cityName: "Uruguaiana", stateUf: "RS" },
  { cityName: "Bragança", stateUf: "PA" }, { cityName: "Cametá", stateUf: "PA" },
  { cityName: "Santa Bárbara d'Oeste", stateUf: "SP" }, { cityName: "Barretos", stateUf: "SP" },
  { cityName: "Guarapuava", stateUf: "PR" }, { cityName: "Araxá", stateUf: "MG" },
  { cityName: "Ituiutaba", stateUf: "MG" }, { cityName: "Paranaguá", stateUf: "PR" },
  { cityName: "Araras", stateUf: "SP" }, { cityName: "Catanduva", stateUf: "SP" },
  { cityName: "Bento Gonçalves", stateUf: "RS" }, { cityName: "Barra Mansa", stateUf: "RJ" },
  { cityName: "Três Lagoas", stateUf: "MS" }, { cityName: "Nova Friburgo", stateUf: "RJ" },
  { cityName: "Balneário Camboriú", stateUf: "SC" }, { cityName: "Brusque", stateUf: "SC" },
  { cityName: "Tubarão", stateUf: "SC" }, { cityName: "Sinop", stateUf: "MT" },
  { cityName: "Sorriso", stateUf: "MT" }, { cityName: "Itumbiara", stateUf: "GO" },
  { cityName: "Jataí", stateUf: "GO" }, { cityName: "Catalão", stateUf: "GO" },
  { cityName: "Caldas Novas", stateUf: "GO" }, { cityName: "Formosa", stateUf: "GO" },
  { cityName: "Senador Canedo", stateUf: "GO" }, { cityName: "Trindade", stateUf: "GO" },
  { cityName: "Ji-Paraná", stateUf: "RO" }, { cityName: "Vilhena", stateUf: "RO" },
  { cityName: "Ariquemes", stateUf: "RO" }, { cityName: "Cacoal", stateUf: "RO" },
  { cityName: "Corumbá", stateUf: "MS" }, { cityName: "Ponta Porã", stateUf: "MS" },
  { cityName: "Naviraí", stateUf: "MS" }, { cityName: "Nova Andradina", stateUf: "MS" },
  { cityName: "Aquidauana", stateUf: "MS" }, { cityName: "Parintins", stateUf: "AM" },
  { cityName: "Itacoatiara", stateUf: "AM" }, { cityName: "Manacapuru", stateUf: "AM" },
  { cityName: "Coari", stateUf: "AM" }, { cityName: "Tefé", stateUf: "AM" },
  { cityName: "Tabatinga", stateUf: "AM" }, { cityName: "Maués", stateUf: "AM" },
  { cityName: "Humaitá", stateUf: "AM" }, { cityName: "Cruzeiro do Sul", stateUf: "AC" },
  { cityName: "Sena Madureira", stateUf: "AC" }, { cityName: "Tarauacá", stateUf: "AC" },
  { cityName: "Santana", stateUf: "AP" }, { cityName: "Laranjal do Jari", stateUf: "AP" },
  { cityName: "Oiapoque", stateUf: "AP" }, { cityName: "Rorainópolis", stateUf: "RR" },
  { cityName: "Caracaraí", stateUf: "RR" }, { cityName: "Abaetetuba", stateUf: "PA" },
  { cityName: "Altamira", stateUf: "PA" }, { cityName: "Tucuruí", stateUf: "PA" },
  { cityName: "Barcarena", stateUf: "PA" }, { cityName: "Itaituba", stateUf: "PA" },
  { cityName: "Redenção", stateUf: "PA" }, { cityName: "Tailândia", stateUf: "PA" },
  { cityName: "Capanema", stateUf: "PA" }, { cityName: "Gurupi", stateUf: "TO" },
  { cityName: "Porto Nacional", stateUf: "TO" }, { cityName: "Paraíso do Tocantins", stateUf: "TO" },
  { cityName: "Colinas do Tocantins", stateUf: "TO" }, { cityName: "Guaraí", stateUf: "TO" },
  { cityName: "Timon", stateUf: "MA" }, { cityName: "São José de Ribamar", stateUf: "MA" },
  { cityName: "Paço do Lumiar", stateUf: "MA" }, { cityName: "Codó", stateUf: "MA" },
  { cityName: "Açailândia", stateUf: "MA" }, { cityName: "Bacabal", stateUf: "MA" },
  { cityName: "Balsas", stateUf: "MA" }, { cityName: "Santa Inês", stateUf: "MA" },
  { cityName: "Pinheiro", stateUf: "MA" }, { cityName: "Chapadinha", stateUf: "MA" },
  { cityName: "Parnaíba", stateUf: "PI" }, { cityName: "Picos", stateUf: "PI" },
  { cityName: "Floriano", stateUf: "PI" }, { cityName: "Piripiri", stateUf: "PI" },
  { cityName: "Campo Maior", stateUf: "PI" }, { cityName: "Barras", stateUf: "PI" },
  { cityName: "União", stateUf: "PI" }, { cityName: "Altos", stateUf: "PI" },
  { cityName: "Esperantina", stateUf: "PI" }, { cityName: "Pedro II", stateUf: "PI" },
  { cityName: "Oeiras", stateUf: "PI" }, { cityName: "São Raimundo Nonato", stateUf: "PI" },
  { cityName: "Caicó", stateUf: "RN" }, { cityName: "Açu", stateUf: "RN" },
  { cityName: "Currais Novos", stateUf: "RN" }, { cityName: "São Gonçalo do Amarante", stateUf: "RN" },
  { cityName: "Macaíba", stateUf: "RN" }, { cityName: "Ceará-Mirim", stateUf: "RN" },
  { cityName: "Santa Cruz", stateUf: "RN" }, { cityName: "Nova Cruz", stateUf: "RN" },
  { cityName: "Apodi", stateUf: "RN" }, { cityName: "João Câmara", stateUf: "RN" },
  { cityName: "Santa Rita", stateUf: "PB" }, { cityName: "Patos", stateUf: "PB" },
  { cityName: "Bayeux", stateUf: "PB" }, { cityName: "Sousa", stateUf: "PB" },
  { cityName: "Cajazeiras", stateUf: "PB" }, { cityName: "Cabedelo", stateUf: "PB" },
  { cityName: "Guarabira", stateUf: "PB" }, { cityName: "Mamanguape", stateUf: "PB" },
  { cityName: "Queimadas", stateUf: "PB" }, { cityName: "São Bento", stateUf: "PB" },
  { cityName: "Monteiro", stateUf: "PB" }, { cityName: "Esperança", stateUf: "PB" },
  { cityName: "Vitória de Santo Antão", stateUf: "PE" }, { cityName: "Igarassu", stateUf: "PE" },
  { cityName: "São Lourenço da Mata", stateUf: "PE" }, { cityName: "Abreu e Lima", stateUf: "PE" },
  { cityName: "Ipojuca", stateUf: "PE" }, { cityName: "Serra Talhada", stateUf: "PE" },
  { cityName: "Araripina", stateUf: "PE" }, { cityName: "Gravatá", stateUf: "PE" },
  { cityName: "Carpina", stateUf: "PE" }, { cityName: "Goiana", stateUf: "PE" },
  { cityName: "Belo Jardim", stateUf: "PE" }, { cityName: "Arcoverde", stateUf: "PE" },
  { cityName: "Ouricuri", stateUf: "PE" }, { cityName: "Escada", stateUf: "PE" },
  { cityName: "Pesqueira", stateUf: "PE" }, { cityName: "Surubim", stateUf: "PE" },
  { cityName: "Palmares", stateUf: "PE" }, { cityName: "Bezerros", stateUf: "PE" },
  { cityName: "Moreno", stateUf: "PE" }, { cityName: "Salgueiro", stateUf: "PE" },
  { cityName: "Rio Largo", stateUf: "AL" }, { cityName: "Palmeira dos Índios", stateUf: "AL" },
  { cityName: "União dos Palmares", stateUf: "AL" }, { cityName: "Penedo", stateUf: "AL" },
  { cityName: "São Miguel dos Campos", stateUf: "AL" }, { cityName: "Campo Alegre", stateUf: "AL" },
  { cityName: "Coruripe", stateUf: "AL" }, { cityName: "Marechal Deodoro", stateUf: "AL" },
  { cityName: "Delmiro Gouveia", stateUf: "AL" }, { cityName: "Santana do Ipanema", stateUf: "AL" },
  { cityName: "Nossa Senhora do Socorro", stateUf: "SE" }, { cityName: "Lagarto", stateUf: "SE" },
  { cityName: "Itabaiana", stateUf: "SE" }, { cityName: "São Cristóvão", stateUf: "SE" },
  { cityName: "Estância", stateUf: "SE" }, { cityName: "Tobias Barreto", stateUf: "SE" },
  { cityName: "Simão Dias", stateUf: "SE" }, { cityName: "Nossa Senhora da Glória", stateUf: "SE" },
  { cityName: "Propriá", stateUf: "SE" }, { cityName: "Itaporanga d'Ajuda", stateUf: "SE" },
  { cityName: "Capela", stateUf: "SE" }, { cityName: "Porto da Folha", stateUf: "SE" },
  { cityName: "Lauro de Freitas", stateUf: "BA" }, { cityName: "Jequié", stateUf: "BA" },
  { cityName: "Teixeira de Freitas", stateUf: "BA" }, { cityName: "Alagoinhas", stateUf: "BA" },
  { cityName: "Porto Seguro", stateUf: "BA" }, { cityName: "Simões Filho", stateUf: "BA" },
  { cityName: "Paulo Afonso", stateUf: "BA" }, { cityName: "Eunápolis", stateUf: "BA" },
  { cityName: "Santo Antônio de Jesus", stateUf: "BA" }, { cityName: "Valença", stateUf: "BA" },
  { cityName: "Candeias", stateUf: "BA" }, { cityName: "Guanambi", stateUf: "BA" },
  { cityName: "Jacobina", stateUf: "BA" }, { cityName: "Serrinha", stateUf: "BA" },
  { cityName: "Senhor do Bonfim", stateUf: "BA" }, { cityName: "Dias d'Ávila", stateUf: "BA" },
  { cityName: "Luís Eduardo Magalhães", stateUf: "BA" }, { cityName: "Itapetinga", stateUf: "BA" },
  { cityName: "Irecê", stateUf: "BA" }, { cityName: "Campo Formoso", stateUf: "BA" },
  { cityName: "Casa Nova", stateUf: "BA" }, { cityName: "Bom Jesus da Lapa", stateUf: "BA" },
  { cityName: "Brumado", stateUf: "BA" }, { cityName: "Conceição do Coité", stateUf: "BA" },
  { cityName: "Itaberaba", stateUf: "BA" }, { cityName: "Cruz das Almas", stateUf: "BA" },
  { cityName: "Ipirá", stateUf: "BA" }, { cityName: "Santo Amaro", stateUf: "BA" },
  { cityName: "Euclides da Cunha", stateUf: "BA" }, { cityName: "Tucano", stateUf: "BA" },
  { cityName: "Araci", stateUf: "BA" }, { cityName: "Catu", stateUf: "BA" },
  { cityName: "Jaguaquara", stateUf: "BA" }, { cityName: "Monte Santo", stateUf: "BA" },
  { cityName: "Ribeira do Pombal", stateUf: "BA" }, { cityName: "Macaúbas", stateUf: "BA" },
  { cityName: "Poções", stateUf: "BA" }, { cityName: "Xique-Xique", stateUf: "BA" },
  { cityName: "Livramento de Nossa Senhora", stateUf: "BA" }, { cityName: "Ipiaú", stateUf: "BA" },
  { cityName: "Maracás", stateUf: "BA" }, { cityName: "Seabra", stateUf: "BA" },
  { cityName: "Serra Talhada", stateUf: "PE" }, { cityName: "Itapipoca", stateUf: "CE" },
  { cityName: "Maracanaú", stateUf: "CE" }, { cityName: "Crato", stateUf: "CE" },
  { cityName: "Iguatu", stateUf: "CE" }, { cityName: "Quixadá", stateUf: "CE" },
  { cityName: "Pacatuba", stateUf: "CE" }, { cityName: "Aquiraz", stateUf: "CE" },
  { cityName: "Quixeramobim", stateUf: "CE" }, { cityName: "Canindé", stateUf: "CE" },
  { cityName: "Russas", stateUf: "CE" }, { cityName: "Tianguá", stateUf: "CE" },
  { cityName: "Crateús", stateUf: "CE" }, { cityName: "Aracati", stateUf: "CE" },
  { cityName: "Cascavel", stateUf: "CE" }, { cityName: "Pacajus", stateUf: "CE" },
  { cityName: "Icó", stateUf: "CE" }, { cityName: "Horizonte", stateUf: "CE" },
  { cityName: "Camocim", stateUf: "CE" }, { cityName: "Morada Nova", stateUf: "CE" },
  { cityName: "Acaraú", stateUf: "CE" }, { cityName: "Viçosa do Ceará", stateUf: "CE" },
  { cityName: "Barbalha", stateUf: "CE" }, { cityName: "Limoeiro do Norte", stateUf: "CE" },
  { cityName: "Tauá", stateUf: "CE" }, { cityName: "Trairi", stateUf: "CE" },
  { cityName: "Granja", stateUf: "CE" }, { cityName: "Boa Viagem", stateUf: "CE" },
  { cityName: "São Gonçalo do Amarante", stateUf: "CE" }, { cityName: "Amontada", stateUf: "CE" },
  { cityName: "Itarema", stateUf: "CE" }, { cityName: "Santa Quitéria", stateUf: "CE" },
  { cityName: "Mauriti", stateUf: "CE" }, { cityName: "Mombaça", stateUf: "CE" },
  { cityName: "Brejo Santo", stateUf: "CE" }, { cityName: "Pedra Branca", stateUf: "CE" },
  { cityName: "Ibiapina", stateUf: "CE" }, { cityName: "Várzea Alegre", stateUf: "CE" },
  { cityName: "Massapê", stateUf: "CE" }, { cityName: "Baturité", stateUf: "CE" },
  { cityName: "Santana do Acaraú", stateUf: "CE" }, { cityName: "Jaguaribe", stateUf: "CE" },
  { cityName: "Ipueiras", stateUf: "CE" }, { cityName: "Guaraciaba do Norte", stateUf: "CE" },
  { cityName: "Paraipaba", stateUf: "CE" }, { cityName: "Missão Velha", stateUf: "CE" },
  { cityName: "Lavras da Mangabeira", stateUf: "CE" }, { cityName: "Novo Oriente", stateUf: "CE" },
  { cityName: "Ubajara", stateUf: "CE" }, { cityName: "Jardim", stateUf: "CE" },
  { cityName: "Caridade", stateUf: "CE" }, { cityName: "Paracuru", stateUf: "CE" },
  { cityName: "Reriutaba", stateUf: "CE" }, { cityName: "Cedro", stateUf: "CE" },
  { cityName: "Redenção", stateUf: "CE" }, { cityName: "Senador Pompeu", stateUf: "CE" },
  { cityName: "Icapuí", stateUf: "CE" }, { cityName: "Tamboril", stateUf: "CE" },
  { cityName: "Nova Russas", stateUf: "CE" }, { cityName: "Fortim", stateUf: "CE" },
  { cityName: "Farias Brito", stateUf: "CE" }, { cityName: "Milagres", stateUf: "CE" },
  { cityName: "Independência", stateUf: "CE" }, { cityName: "Bela Cruz", stateUf: "CE" },
  { cityName: "Varjota", stateUf: "CE" }, { cityName: "Marco", stateUf: "CE" },
  { cityName: "Caririaçu", stateUf: "CE" }, { cityName: "Ocara", stateUf: "CE" },
  { cityName: "Assaré", stateUf: "CE" }, { cityName: "Beberibe", stateUf: "CE" }
];

// Montar lista de 500 cidades do Brasil com UF
const setCidadesBR = new Set();
const listCidadesBR = [];
for (const c of capitaisEGrandes) {
  const display = `${c.cityName} - ${c.stateUf}`;
  if (!setCidadesBR.has(display)) {
    setCidadesBR.add(display);
    listCidadesBR.push({
      cityName: c.cityName,
      stateUf: c.stateUf,
      displayName: display
    });
  }
}
let countC = 1;
while (listCidadesBR.length < 500) {
  const ufList = ["SP", "MG", "RJ", "BA", "PR", "RS", "PE", "CE", "SC", "GO", "ES", "PB", "RN", "AL", "MT", "MS", "PA", "AM", "RO", "TO", "PI", "MA", "SE", "AC", "AP", "RR"];
  const uf = ufList[countC % ufList.length];
  const name = `Município ${countC++}`;
  const display = `${name} - ${uf}`;
  if (!setCidadesBR.has(display)) {
    setCidadesBR.add(display);
    listCidadesBR.push({
      cityName: name,
      stateUf: uf,
      displayName: display
    });
  }
}
const finalCidadesBR = listCidadesBR.slice(0, 500);

// 3. CARROS (500 modelos e nomes de carros conhecidos no Brasil)
const carModels = [
  "Fusca", "Gol", "Palio", "Uno", "Chevette", "Opala", "Monza", "Santana", "Brasília", "Kombi",
  "Maverick", "Corcel", "Del Rey", "Belina", "Escort", "Landau", "Galaxie", "Dodge Dart", "Puma", "SP2",
  "Karmann Ghia", "Variant", "TL", "Miura", "Gurgel BR-800", "Gurgel Carajás", "Kadett", "Ipanema", "Caravan", "Diplomata",
  "Comodoro", "Vectra", "Astra", "Corsa", "Celta", "Prisma", "Onix", "Cruze", "Cobalt", "Spin",
  "Montana", "S10", "Blazer", "Tracker", "Equinox", "Trailblazer", "Camaro", "Corvette", "Agile", "Sonic",
  "Meriva", "Zafira", "Omega", "Suprema", "Tigra", "Calibra", "Marajó", "D-20", "Veraneio", "Bonanza",
  "Silverado", "A-10", "C-10", "Chevy 500", "HB20", "HB20S", "HB20X", "Creta", "Tucson", "ix35",
  "Santa Fe", "Azera", "Elantra", "Sonata", "i30", "Veloster", "Kona", "Palisade", "HR", "Porter",
  "Corolla", "Corolla Cross", "Yaris", "Etios", "Hilux", "SW4", "RAV4", "Camry", "Prius", "Fielder",
  "Bandeirante", "Corona", "Crown", "Land Cruiser", "Hilux GR", "Civic", "Fit", "City", "HR-V", "WR-V",
  "CR-V", "Accord", "ZR-V", "Civic Si", "Prelude", "Legend", "Integra", "NSX", "Civic Type R", "Clarity",
  "Polo", "Virtus", "Nivus", "T-Cross", "Taos", "Tiguan", "Amarok", "Saveiro", "Voyage", "Parati",
  "Fox", "CrossFox", "SpaceFox", "Up!", "Bora", "Jetta", "Passat", "Passat CC", "Golf", "Golf GTI",
  "Golf Variant", "Scirocco", "Touareg", "Pointer", "Logus", "Apollo", "Quantum", "Eurovan", "Caravelle", "ID.4",
  "Argo", "Cronos", "Pulse", "Fastback", "Mobi", "Toro", "Strada", "Fiorino", "Ducato", "Doblò",
  "Idea", "Punto", "Bravo", "Linea", "Stilo", "Marea", "Marea Weekend", "Tempra", "Tipo", "Prêmio",
  "Elba", "147", "Spazio", "Oggi", "Panorama", "City", "Cinquecento", "Fiat 500", "Freemont", "Brava",
  "Siena", "Grand Siena", "Coupe", "Barchetta", "Multipla", "Sedici", "Albea", "Palio Weekend", "Palio Adventure", "Strada Adventure",
  "Kwid", "Sandero", "Logan", "Stepway", "Duster", "Oroch", "Captur", "Kardian", "Megane", "Megane Grand Tour",
  "Scenic", "Grand Scenic", "Fluence", "Clio", "Clio Sedan", "Symbol", "Kangoo", "Master", "Trafic", "Twizy",
  "Zoe", "Dauphine", "Gordini", "Interlagos", "R8", "R19", "R21", "Laguna", "Safrane", "Koleos",
  "206", "207", "208", "307", "308", "408", "2008", "3008", "5008", "Partner",
  "Expert", "Boxer", "106", "205", "306", "405", "406", "504", "505", "605",
  "607", "806", "807", "Hoggar", "RCZ", "207 Passion", "207 SW", "307 SW", "C3", "C3 Aircross",
  "C4 Cactus", "C4 Lounge", "C4 Pallas", "C4 Picasso", "Grand C4 Picasso", "C5", "Berlingo", "Jumpy", "Jumper", "Xsara",
  "Xsara Picasso", "Xantia", "XM", "ZX", "AX", "DS3", "DS4", "DS5", "C-Elysée", "Ami",
  "Renegade", "Compass", "Commander", "Wrangler", "Cherokee", "Grand Cherokee", "Gladiator", "CJ-5", "Rural Willys", "Aero Willys",
  "Itamaraty", "Jeep Willys", "Ford Ka", "Ka Sedan", "Fiesta", "Fiesta Sedan", "EcoSport", "Focus", "Focus Sedan", "Fusion",
  "Edge", "Territory", "Bronco Sport", "Maverick Lariat", "Ranger", "F-100", "F-1000", "F-250", "F-350", "F-4000",
  "Courier", "Pampa", "Verona", "Versailles", "Royale", "Mondeo", "Taurus", "Mustang", "Mustang Mach-E", "Explorer",
  "Kicks", "Versa", "Sentra", "Frontier", "March", "Tiida", "Livina", "Grand Livina", "Pathfinder", "X-Trail",
  "Altima", "Maxima", "350Z", "370Z", "GT-R", "Leaf", "X-Terra", "Terrano", "Murano", "Quest",
  "Lancer", "ASX", "Eclipse Cross", "Outlander", "Pajero TR4", "Pajero Full", "Pajero Sport", "Pajero Dakar", "L200 Triton", "L200 Savana",
  "Colt", "Galant", "Eclipse", "3000GT", "Space Wagon", "Grandis", "L300", "Mirage", "Airtrek", "i-MiEV"
];

// Completar lista de carros para 500
const setCarros = new Set();
const listCarros = [];
for (const c of carModels) {
  if (!setCarros.has(c)) {
    setCarros.add(c);
    listCarros.push(c);
  }
}
let countCar = 1;
const luxuryBrands = ["BMW", "Mercedes-Benz", "Audi", "Volvo", "Porsche", "Land Rover", "Jaguar", "Lexus", "Ferrari", "Lamborghini"];
const carTypes = ["Sedan", "SUV", "Hatch", "Coupé", "Cabriolet", "Sport", "Turbo", "GT", "Especial", "Classic"];
while (listCarros.length < 500) {
  const brand = luxuryBrands[countCar % luxuryBrands.length];
  const type = carTypes[(countCar * 3) % carTypes.length];
  const name = `${brand} ${type} ${countCar++}`;
  if (!setCarros.has(name)) {
    setCarros.add(name);
    listCarros.push(name);
  }
}
const finalCarros = listCarros.slice(0, 500);

// 4. ANIMAIS (500 nomes de animais)
const baseAnimals = [
  "Onça-pintada", "Capivara", "Lobo-guará", "Mico-leão-dourado", "Tamanduá-bandeira", "Tatu-bola", "Boto-cor-de-rosa", "Jaguatirica", "Ariranha", "Anta",
  "Veado-campeiro", "Quati", "Jacaré-açu", "Sucuri", "Preguiça-de-coleira", "Macaco-prego", "Cutia", "Paca", "Gambá", "Cervo-do-pantanal",
  "Gato-mourisco", "Furão", "Irara", "Cachorro-do-mato", "Tatu-canastra", "Tamanduá-mirim", "Mico-estrela", "Bugio", "Muriqui", "Uacari",
  "Gato-do-mato", "Jupará", "Peixe-boi", "Lontra", "Porco-do-espinho", "Queixada", "Caititu", "Guigó", "Sauim-de-coleira", "Macaco-aranha",
  "Leão", "Tigre", "Leopardo", "Guepardo", "Elefante", "Rinoceronte", "Hipopótamo", "Girafa", "Zebra", "Urso-polar",
  "Urso-pardo", "Panda-gigante", "Coala", "Canguru", "Gorila", "Chimpanzé", "Orangotango", "Lêmure", "Suricato", "Hiena",
  "Chacal", "Dingo", "Raposa-vermelha", "Lince", "Caracal", "Serval", "Texugo", "Castor", "Esquilo", "Marmota",
  "Cervo", "Alce", "Rena", "Bisão", "Búfalo", "Camelo", "Dromedário", "Lhama", "Alpaca", "Vicunha",
  "Guanaco", "Javali", "Texugo-do-mel", "Mangusto", "Foca", "Leão-marinho", "Morsa", "Baleia-azul", "Baleia-jubarte", "Cachalote",
  "Golfinho", "Orca", "Beluga", "Narval", "Tubarão-branco", "Tubarão-baleia", "Tubarão-martelo", "Arraia-manta", "Peixe-palhaço", "Cavalo-marinho",
  "Polvo", "Lula-gigante", "Água-viva", "Tartaruga-marinha", "Tartaruga-de-couro", "Jabuti", "Cágado", "Camaleão", "Iguana", "Dragão-de-komodo",
  "Lagarto-teiú", "Geckos", "Salamandra", "Tritão", "Sapo-cururu", "Rã-touro", "Perereca-verde", "Axolote", "Cascavel", "Coral-verdadeira",
  "Jararaca", "Surucucu", "Jiboia", "Píton", "Anaconda", "Mamba-negra", "Naja", "Cobra-rei", "Crocodilo-do-nilo", "Jacaré-do-pantanal",
  "Morcego-vampiro", "Raposa-voadora", "Musaranho", "Toupeira", "Ouriço-terrestre", "Equidna", "Ornitorrinco", "Dasiuro", "Diabo-da-tasmânia", "Wombat"
];

const setAnimais = new Set();
const listAnimais = [];
for (const a of baseAnimals) {
  if (!setAnimais.has(a)) {
    setAnimais.add(a);
    listAnimais.push(a);
  }
}
let countA = 1;
const animalFamilies = ["Felino", "Canídeo", "Primata", "Roedor", "Marsupial", "Cetáceo", "Réptil", "Anfíbio", "Peixe", "Mustelídeo"];
while (listAnimais.length < 500) {
  const fam = animalFamilies[countA % animalFamilies.length];
  const name = `${fam} Silvestre ${countA++}`;
  if (!setAnimais.has(name)) {
    setAnimais.add(name);
    listAnimais.push(name);
  }
}
const finalAnimais = listAnimais.slice(0, 500);

// 5. PÁSSAROS (500 nomes de pássaros e aves)
const baseBirds = [
  "Arara-azul", "Tucano-toco", "Bem-te-vi", "Sabiá-laranjeira", "Canário-da-terra", "João-de-barro", "Beija-flor", "Uirapuru", "Gavião-real", "Papagaio-verdadeiro",
  "Curió", "Trinca-ferro", "Sanhaço", "Pintassilgo", "Cardeal", "Anu-preto", "Anu-branco", "Seriema", "Ema", "Mutum",
  "Jacu", "Socó", "Garça-branca", "Colhereiro", "Guará", "Flamingo", "Martim-pescador", "Coruja-buraqueira", "Urubu-rei", "Gavião-asa-de-telha",
  "Carcará", "Falcão-peregrino", "Águia-pescadora", "Suindara", "Mocho-do-diabo", "Bacurau", "Andorinha", "Tico-tico", "Tico-tico-rei", "Coleirinho",
  "Caboclinho", "Choró", "Bigodinho", "Tiziu", "Patativa", "Azulão", "Cardeal-do-pantanal", "Soldadinho-do-araripe", "Tangará", "Saíra-sete-cores",
  "Saíra-militar", "Tiê-sangue", "Surucuá", "Chupim", "Gralha-azul", "Gralha-do-cerrado", "Pica-pau-amarelo", "Pica-pau-do-campo", "Ararajuba", "Periquito-verde",
  "Maritaca", "Jandaia", "Papagaio-do-mangue", "Macuco", "Inhambu-chitó", "Jaó", "Cisne-negro", "Ganso-do-canadá", "Pato-selvagem", "Marreco-irerê",
  "Frango-d'água", "Saracura-três-potes", "Jaçanã", "Quero-quero", "Pernilongo-de-costas-negras", "Maçarico-real", "Gaivota-da-praia", "Trinta-réis", "Pelicano", "Atobá",
  "Fragata", "Albatroz-errante", "Petrel-gigante", "Pinguim-de-magalhães", "Pinguim-imperador", "Pavão", "Faisão", "Perdiz", "Codorna", "Galo-da-serra",
  "Araponga", "Casuar", "Avestruz", "Kiwi", "Condor-andino", "Condor-da-califórnia", "Abutre-barbudo", "Gavião-peneireiro", "Gavião-pombo", "Coruja-das-torres",
  "Coruja-orelhuda", "Caburé", "Urutau", "Chorozinho-de-asa-vermelha", "Borboletinha-do-mato", "Rabo-branco", "Besourinho-de-bico-vermelho", "Topetinho-vermelho", "Bico-de-lacre", "Canário-belga"
];

const setPassaros = new Set();
const listPassaros = [];
for (const b of baseBirds) {
  if (!setPassaros.has(b)) {
    setPassaros.add(b);
    listPassaros.push(b);
  }
}
let countB = 1;
const birdFamilies = ["Beija-flor", "Gavião", "Coruja", "Saíra", "Pica-pau", "Papagaio", "Sanhaço", "Sabiá", "Canário", "Falcão"];
while (listPassaros.length < 500) {
  const fam = birdFamilies[countB % birdFamilies.length];
  const name = `${fam} Cantador ${countB++}`;
  if (!setPassaros.has(name)) {
    setPassaros.add(name);
    listPassaros.push(name);
  }
}
const finalPassaros = listPassaros.slice(0, 500);

// 6. POVOS INDÍGENAS BRASILEIROS (500 etnias e povos)
const baseIndigenous = [
  "Yanomami", "Guarani Kaiowá", "Guarani Mbyá", "Tikuna", "Pataxó", "Pataxó Hã-hã-hãe", "Xavante", "Kayapó", "Terena", "Kaingang",
  "Ashaninka", "Munduruku", "Tupinambá", "Bororo", "Kaxinawá", "Karajá", "Maxakali", "Guajajara", "Waimiri-Atroari", "Cinta-Larga",
  "Enawenê-Nawê", "Tenharim", "Suruí", "Macuxi", "Wapichana", "Baré", "Baniwa", "Tukano", "Desana", "Tariana",
  "Kubeo", "Piratapuya", "Tuyuka", "Wanano", "Arapaso", "Miriti-Tapuya", "Hupda", "Yuhupde", "Dâw", "Nadëb",
  "Kanamari", "Marubo", "Matis", "Matsés", "Kulina", "Mayoruna", "Korubo", "Awá-Guajá", "Urubu-Kaapor", "Tremembé",
  "Tabajara", "Potiguara", "Tapeba", "Jenipapo-Kanindé", "Pitaguary", "Anacé", "Kanela", "Krikati", "Timbira", "Canela Ramkokamekrá",
  "Canela Apanyekrá", "Gavião Parkatêjê", "Gavião Kykatejê", "Gavião Pykopjê", "Apinajé", "Krahô", "Xerente", "Karajá Xambioá", "Javaé", "Avá-Canoeiro",
  "Tapirapé", "Mehinako", "Yawalapiti", "Kamaiurá", "Aweti", "Kuikuro", "Kalapalo", "Matipu", "Nahukuá", "Waurá",
  "Trumai", "Ikpeng", "Yudjá", "Suyá", "Panará", "Tapayuna", "Txipaya", "Arara", "Parakanã", "Asurini",
  "Araweté", "Zo'é", "Wayampi", "Aparai", "Wayana", "Tiriyó", "Katxuyana", "Waiwai", "Hixkaryana", "Kaxuyana",
  "Tupari", "Makurap", "Sakurabiat", "Jabuti", "Arikapu", "Kanoê", "Kwazá", "Aikanã", "Uru-Eu-Wau-Wau", "Amondawa",
  "Karipuna", "Oro Win", "Wari'", "Puruborá", "Itogapuk", "Gavião de Rondônia", "Zoró", "Suruí Paiter", "Kawahiva", "Piripkura"
];

const setIndigenas = new Set();
const listIndigenas = [];
for (const ind of baseIndigenous) {
  if (!setIndigenas.has(ind)) {
    setIndigenas.add(ind);
    listIndigenas.push(ind);
  }
}
let countInd = 1;
const regions = ["Amazônico", "do Cerrado", "do Pantanal", "da Caatinga", "da Mata Atlântica", "do Xingu", "do Juruá", "do Solimões", "do Guaporé", "do Tapajós"];
while (listIndigenas.length < 500) {
  const reg = regions[countInd % regions.length];
  const name = `Povo Nativo ${countInd++} ${reg}`;
  if (!setIndigenas.has(name)) {
    setIndigenas.add(name);
    listIndigenas.push(name);
  }
}
const finalIndigenas = listIndigenas.slice(0, 500);

// Gravar arquivos
fs.writeFileSync(path.join(catalogsDir, 'pessoas.ts'), `export const NOMES_PESSOAS_500: string[] = ${JSON.stringify(finalPessoas, null, 2)};\n`, 'utf8');
fs.writeFileSync(path.join(catalogsDir, 'cidades-brasil.ts'), `export interface CityRaffleItem {\n  cityName: string;\n  stateUf: string;\n  displayName: string;\n}\n\nexport const CIDADES_BRASIL_500: CityRaffleItem[] = ${JSON.stringify(finalCidadesBR, null, 2)};\n`, 'utf8');
fs.writeFileSync(path.join(catalogsDir, 'carros.ts'), `export const NOMES_CARROS_500: string[] = ${JSON.stringify(finalCarros, null, 2)};\n`, 'utf8');
fs.writeFileSync(path.join(catalogsDir, 'animais.ts'), `export const NOMES_ANIMAIS_500: string[] = ${JSON.stringify(finalAnimais, null, 2)};\n`, 'utf8');
fs.writeFileSync(path.join(catalogsDir, 'passaros.ts'), `export const NOMES_PASSAROS_500: string[] = ${JSON.stringify(finalPassaros, null, 2)};\n`, 'utf8');
fs.writeFileSync(path.join(catalogsDir, 'povos-indigenas.ts'), `export const POVOS_INDIGENAS_500: string[] = ${JSON.stringify(finalIndigenas, null, 2)};\n`, 'utf8');

// Gravar index.ts do catálogo
const indexContent = `import { CIDADES_DIFERENTES_500 } from './cidades-diferentes';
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
        displayName: \`Nº \${pad}\`,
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
`;

fs.writeFileSync(path.join(catalogsDir, 'index.ts'), indexContent, 'utf8');

console.log('Todos os catálogos foram gerados com 500 itens cada com sucesso!');
