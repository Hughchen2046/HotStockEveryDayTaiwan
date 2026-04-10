export interface StockRecord {
  rank: number;
  code: string;
  name: string;
  tradeVolume: string;
  transaction: string;
  openingPrice: string;
  highestPrice: string;
  lowestPrice: string;
  closingPrice: string;
  dir: string;
  change: string;
  lastBestBidPrice: string;
  lastBestAskPrice: string;
}

export interface DayData {
  date: string;
  title: string;
  records: StockRecord[];
  fetchedAt: string;
}

export type PeriodType = 'day' | 'week' | 'month' | 'quarter' | 'year';

export interface StockDataState {
  loading: boolean;
  error: string | null;
  dayData: DayData | null;
  multiData: DayData[];
  period: PeriodType;
  selectedDate: string;
}
