/**
 * Utilitário de Compactação de Imagens no Cliente
 * Redimensiona e comprime imagens (JPEG/PNG/WEBP) antes do envio para o servidor,
 * evitando estouro de payload, lentidão na rede e excesso de armazenamento no banco de dados.
 */

export interface CompressionResult {
  base64: string;
  originalSize: number;
  compressedSize: number;
  originalFormatted: string;
  compressedFormatted: string;
  reductionPercent: number;
  width: number;
  height: number;
  fileName: string;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export async function compressImage(
  file: File,
  maxWidth = 1280,
  maxHeight = 1280,
  quality = 0.75
): Promise<CompressionResult> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      return reject(new Error('O arquivo selecionado não é uma imagem válida.'));
    }

    const originalSize = file.size;
    const reader = new FileReader();

    reader.onload = (event) => {
      const img = new Image();

      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Manter a proporção original ao redimensionar se ultrapassar os limites
        if (width > maxWidth || height > maxHeight) {
          if (width / maxWidth > height / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Não foi possível inicializar o processador de imagem.'));
        }

        // Renderização suave de alta qualidade
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Exportação como JPEG com compressão otimizada
        const outputMime = 'image/jpeg';
        const compressedBase64 = canvas.toDataURL(outputMime, quality);

        // Cálculo do tamanho real em bytes a partir da string base64
        const head = `data:${outputMime};base64,`;
        const base64Data = compressedBase64.replace(head, '');
        const compressedSize = Math.round((base64Data.length * 3) / 4);

        const reductionPercent = originalSize > compressedSize
          ? Math.round(((originalSize - compressedSize) / originalSize) * 100)
          : 0;

        // Nome do arquivo seguro com extensão .jpg
        const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
        const safeName = `${baseName.replace(/[^a-zA-Z0-9_-]/g, '_')}_compactado.jpg`;

        resolve({
          base64: compressedBase64,
          originalSize,
          compressedSize,
          originalFormatted: formatBytes(originalSize),
          compressedFormatted: formatBytes(compressedSize),
          reductionPercent,
          width,
          height,
          fileName: safeName,
        });
      };

      img.onerror = () => reject(new Error('Não foi possível carregar a imagem para compactação.'));
      img.src = event.target?.result as string;
    };

    reader.onerror = () => reject(new Error('Erro na leitura do arquivo de imagem selecionado.'));
    reader.readAsDataURL(file);
  });
}
