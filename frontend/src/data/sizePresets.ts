export interface SizePreset {
  ratio: string;
  label: string;
  width: number;
  height: number;
}

export const sizePresets: SizePreset[] = [
  { ratio: '1:1', label: 'Square', width: 4096, height: 4096 },
  { ratio: '4:3', label: 'Landscape', width: 4096, height: 3072 },
  { ratio: '3:4', label: 'Portrait', width: 3072, height: 4096 },
  { ratio: '16:9', label: 'Widescreen', width: 4096, height: 2304 },
  { ratio: '9:16', label: 'Mobile', width: 2304, height: 4096 },
  { ratio: '21:9', label: 'Ultrawide', width: 3840, height: 1646 },
  { ratio: '2:1', label: 'Panoramic', width: 4096, height: 2048 },
  { ratio: '3:2', label: 'Classic', width: 4096, height: 2731 },
  { ratio: '2:3', label: 'Classic Portrait', width: 2731, height: 4096 }
];
