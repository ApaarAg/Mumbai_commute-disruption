import React, { useEffect, useRef, useState } from 'react';

interface StationSelectProps {
  id: string;
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}

export const StationSelect: React.FC<StationSelectProps> = ({
  id,
  label,
  value,
  options,
  onChange,
}) => {
  const containerRef =  useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState(value);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setIsOpen(false);
        setQuery(value);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen, value]);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredOptions = normalizedQuery === value.trim().toLowerCase()
    ? options
    : options.filter(option => option.toLowerCase().includes(normalizedQuery));

  const closeOnFocusLeave = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsOpen(false);
      setQuery(value);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || !isOpen) return;
    event.preventDefault();
    setIsOpen(false);
    setQuery(value);
    inputRef.current?.focus();
  };

  const chooseStation = (station: string) => {
    onChange(station);
    setQuery(station);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative" onBlur={closeOnFocusLeave} onKeyDown={handleKeyDown}>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        value={isOpen ? query : value}
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={`${id}-options`}
        aria-label={label}
        onFocus={() => {
          setQuery(value);
          setIsOpen(true);
        }}
        onChange={event => {
          setQuery(event.target.value);
          setIsOpen(true);
        }}
        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none"
      />
      {isOpen && (
        <div
          id={`${id}-options`}
          role="listbox"
          className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
        >
          {filteredOptions.length > 0 ? filteredOptions.map(station => (
            <button
              key={station}
              type="button"
              role="option"
              aria-selected={station === value}
              onMouseDown={event => event.preventDefault()}
              onClick={() => chooseStation(station)}
              className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-800 hover:bg-sky-50 focus:bg-sky-50 focus:outline-none"
            >
              {station}
            </button>
          )) : (
            <p className="px-3.5 py-2 text-xs text-slate-500" role="status">No stations found.</p>
          )}
        </div>
      )}
    </div>
  );
};
