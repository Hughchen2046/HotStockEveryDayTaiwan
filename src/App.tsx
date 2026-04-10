import { useState } from 'react';
import Header from './components/Header';
import DateSelector from './components/DateSelector';
import StockTable from './components/StockTable';
import StockChart from './components/StockChart';
import AnalystComment from './components/AnalystComment';
import { todayYYYYMMDD } from './utils/dateUtils';
import type { PeriodType } from './types/stock';
import { useStockData } from './hooks/useStockData';

function App() {
  const [period, setPeriod] = useState<PeriodType>('day');
  const [selectedDate, setSelectedDate] = useState<string>(todayYYYYMMDD());
  const { loading, error, dayData, multiData, fetchData, fromCache } = useStockData();

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: 'var(--color-bg-primary)' }}
    >
      <Header />
      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 py-6 flex flex-col gap-5">
        <DateSelector
          period={period}
          selectedDate={selectedDate}
          onPeriodChange={setPeriod}
          onDateChange={setSelectedDate}
          onSearch={(p, d) => fetchData(p, d)}
          loading={loading}
        />
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <div className="lg:col-span-3">
            <StockTable data={dayData} loading={loading} error={error} fromCache={fromCache} />
          </div>
          <div className="lg:col-span-2">
            <StockChart
              multiData={multiData}
              period={period}
              loading={loading}
              dayData={dayData}
            />
          </div>
        </div>
        <AnalystComment data={dayData} multiData={multiData} period={period} />
      </main>
    </div>
  );
}

export default App;
