import { useState } from 'react';
import './Calendar.css';

/**
 * Calendar component
 * Allows selection of dates and weeks to filter meetings
 */
export function Calendar({ onDateSelect, selectedDates = [] }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectionMode, setSelectionMode] = useState('date'); // 'date' or 'week'
  const [selectedWeeks, setSelectedWeeks] = useState(new Set());

  // Get first day of month
  const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const lastDay = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay();

  // Create calendar grid
  const calendarDays = [];
  for (let i = 0; i < startingDayOfWeek; i++) {
    calendarDays.push(null); // Empty cells before first day
  }
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push(new Date(currentDate.getFullYear(), currentDate.getMonth(), i));
  }

  // Get week number for a date
  const getWeekNumber = (date) => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  };

  // Get week key (year-weeknumber)
  const getWeekKey = (date) => {
    return `${date.getFullYear()}-${getWeekNumber(date)}`;
  };

  // Get dates for a week
  const getDatesInWeek = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day;
    const startOfWeek = new Date(d.setDate(diff));
    
    const datesInWeek = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(date.getDate() + i);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      datesInWeek.push(`${year}-${month}-${day}`);
    }
    return datesInWeek;
  };

  const handleDateClick = (date) => {
    if (!date) return;

    // Format date as YYYY-MM-DD (ISO format)
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

    let newDates;

    if (selectedDates.includes(dateStr)) {
      newDates = selectedDates.filter(d => d !== dateStr);
    } else {
      newDates = [...selectedDates, dateStr];
    }

    onDateSelect(newDates, 'date');
  };

  const handleWeekClick = (date) => {
    if (!date) return;

    const weekKey = getWeekKey(date);
    const newWeeks = new Set(selectedWeeks);

    if (newWeeks.has(weekKey)) {
      newWeeks.delete(weekKey);
    } else {
      newWeeks.add(weekKey);
    }

    setSelectedWeeks(newWeeks);

    // Convert selected weeks to dates
    const weeksArray = Array.from(newWeeks);
    const allDates = [];
    
    weeksArray.forEach(weekKey => {
      // Parse week key and reconstruct a date in that week
      const [year, week] = weekKey.split('-').map(Number);
      const simple = new Date(year, 0, 1 + (week - 1) * 7);
      const datesInWeek = getDatesInWeek(simple);
      datesInWeek.forEach(d => {
        allDates.push(d); // d is already a YYYY-MM-DD string
      });
    });

    onDateSelect(allDates, 'week');
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const isDateSelected = (date) => {
    if (!date) return false;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    return selectedDates.includes(dateStr);
  };

  const isDateInSelectedWeek = (date) => {
    if (!date) return false;
    const weekKey = getWeekKey(date);
    return selectedWeeks.has(weekKey);
  };

  const isToday = (date) => {
    if (!date) return false;
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const monthYear = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="calendar-widget">
      <div className="calendar-header">
        <h3>Calendar</h3>
        <div className="calendar-mode">
          <button
            className={`mode-btn ${selectionMode === 'date' ? 'active' : ''}`}
            onClick={() => setSelectionMode('date')}
          >
            Date
          </button>
          <button
            className={`mode-btn ${selectionMode === 'week' ? 'active' : ''}`}
            onClick={() => setSelectionMode('week')}
          >
            Week
          </button>
        </div>
      </div>

      <div className="calendar-nav">
        <button className="calendar-nav-btn" onClick={handlePrevMonth} title="Previous month">
          ←
        </button>
        <div className="calendar-month-year">{monthYear}</div>
        <button className="calendar-nav-btn" onClick={handleNextMonth} title="Next month">
          →
        </button>
        <button className="calendar-today-btn" onClick={handleToday}>
          Today
        </button>
      </div>

      <div className="calendar-weekdays">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="weekday-label">
            {day}
          </div>
        ))}
      </div>

      <div className="calendar-grid">
        {calendarDays.map((date, idx) => {
          const isSelected = date && (
            selectionMode === 'date' 
              ? isDateSelected(date)
              : isDateInSelectedWeek(date)
          );
          const isTodayDate = date && isToday(date);

          return (
            <div
              key={idx}
              className={`calendar-day ${date ? '' : 'empty'} ${isSelected ? 'selected' : ''} ${isTodayDate ? 'today' : ''}`}
              onClick={() => {
                if (selectionMode === 'date') {
                  handleDateClick(date);
                } else {
                  handleWeekClick(date);
                }
              }}
            >
              {date && date.getDate()}
            </div>
          );
        })}
      </div>

      {(selectedDates.length > 0 || selectedWeeks.size > 0) && (
        <div className="calendar-selection-info">
          <div className="info-text">
            {selectionMode === 'date' 
              ? `${selectedDates.length} date${selectedDates.length !== 1 ? 's' : ''} selected`
              : `${selectedWeeks.size} week${selectedWeeks.size !== 1 ? 's' : ''} selected`
            }
          </div>
          <button
            className="clear-btn"
            onClick={() => {
              onDateSelect([], selectionMode);
              setSelectedWeeks(new Set());
            }}
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
