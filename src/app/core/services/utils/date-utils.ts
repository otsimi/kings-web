export function formatPredictionDate(
    date: Date = new Date()
  ): string {
  
    const day = String(
      date.getDate()
    ).padStart(2, '0');
  
    const month = String(
      date.getMonth() + 1
    ).padStart(2, '0');
  
    const year = date.getFullYear();
  
    return `${day}/${month}/${year}`;
  
  }
  
  export function getPastDate(
    days: number
  ): string {
  
    const date = new Date();
  
    date.setDate(
      date.getDate() - days
    );
  
    return formatPredictionDate(date);
  
  }
  