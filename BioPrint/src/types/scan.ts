export type ScanResult = {
  id?: string;
  userId: string;
  bloodGroup: string;
  confidence: string;
  imageUrl?: string;
  reportUrl?: string;
  createdAt: Date;
};