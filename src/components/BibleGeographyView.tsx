import { useMemo, useState } from 'react';
import { BookOpen, Compass, MapPin, Search, Sparkles, Trophy, Users, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BIBLICAL_LOCATIONS,
  GEOGRAPHY_REGIONS,
  type BiblicalLocation,
  type GeographyRegion,
} from '../data/bibleGeography';
import { DiscoveryMiniQuizModal } from './DiscoveryMiniQuizModal';

interface BibleGeographyViewProps {
  onOpenInReader: (bookName: string, chapter: number) => void;
  onLaunchTrivia?: (topic: string) => void;
}

export function BibleGeographyView({ onOpenInReader, onLaunchTrivia }: BibleGeographyViewProps) {
  const [selectedRegion, setSelectedRegion] = useState<GeographyRegion | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLocation, setActiveLocation] = useState<BiblicalLocation | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BIBLICAL_LOCATIONS.filter((loc) => {
      if (selectedRegion !== 'All' && loc.region !== selectedRegion) return false;
      if (!q) return true;
      const hay = `${loc.name} ${loc.ancientTitle} ${loc.region} ${loc.description} ${loc.keyPeople.join(' ')} ${loc.keyEvents.join(' ')} ${loc.scriptureRefs.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [selectedRegion, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-[28px] border border-[#EEE5F2] dark:border-white/10 bg-gradient-to-br from-[#2B1456] via-[#5418A6] to-[#B51CE9] p-5 sm:p-6 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wide">
              <Compass className="w-3.5 h-3.5 text-[#F5BD43]" />
              Bible World Atlas
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight">
              Walk the Lands of Scripture
            </h2>
            <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
              Explore {BIBLICAL_LOCATIONS.length} foundational biblical cities, rivers, mountains, and mission hubs from Mesopotamia to Rome.
            </p>
          </div>
          <div className="shrink-0 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setQuizOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#4B168D] min-h-[44px] px-4 py-2 text-xs font-extrabold shadow-md hover:bg-[#FAF6FD] transition-colors cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-[#F59E0B]" />
              Atlas Quiz
            </button>
            <div className="rounded-2xl bg-white/12 border border-white/15 px-4 py-2 text-center">
              <p className="font-display text-xl font-extrabold text-[#F5BD43] tabular-nums leading-none">
                {BIBLICAL_LOCATIONS.length}
              </p>
              <p className="mt-0.5 text-[10px] font-semibold text-white/85">Places</p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Schematic Ancient Mediterranean / Levant SVG Map */}
      <div className="rounded-[26px] border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-3.5 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm sm:text-base font-extrabold text-[#171321] dark:text-white">
              Interactive Regional Overview Map
            </h3>
            <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9]">
              Stylized historical region diagram (approximate relative placement, not GPS scale). Tap any pin to inspect.
            </p>
          </div>
          <span className="text-[11px] font-bold text-[#7515E8] dark:text-[#C79BFF] tabular-nums">
            Showing {filteredLocations.length} pin{filteredLocations.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="w-full overflow-x-auto rounded-[20px] border border-[#E6DAF2] dark:border-white/10 bg-gradient-to-b from-[#DDEFF9] via-[#E8F4FA] to-[#CFE7F5] dark:from-[#122033] dark:via-[#16263A] dark:to-[#101C2C]">
          <svg
            viewBox="0 0 800 420"
            className="w-full min-w-[580px] h-auto block select-none"
            role="img"
            aria-label="Stylized map of the ancient Mediterranean and Near East with clickable biblical locations"
          >
            <defs>
              <linearGradient id="hv-land" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F8EDD9" />
                <stop offset="100%" stopColor="#ECD8BA" />
              </linearGradient>
              <linearGradient id="hv-land-dark" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#2F2840" />
                <stop offset="100%" stopColor="#251E34" />
              </linearGradient>
            </defs>

            {/* Stylized Mediterranean & Surrounding Landmasses */}
            {/* Europe / Italy / Greece / Anatolia */}
            <path
              d="M0,0 L800,0 L800,420 L0,420 L0,255 L110,260 L215,280 L300,295 L385,305 L445,305 L478,240 L488,180 L480,120 L405,112 L335,118 L315,155 L295,125 L260,125 L252,168 L220,152 L175,115 L140,115 L110,132 L78,108 L45,128 L0,108 Z"
              className="fill-[#F3E5CE] dark:fill-[#2A233A] stroke-[#D7C3A3] dark:stroke-white/10 pointer-events-none"
              strokeWidth="1.5"
            />
            {/* Mediterranean Sea label & subtle waves */}
            <path
              d="M0,110 L45,130 L78,110 L110,134 L140,117 L175,117 L220,154 L252,170 L260,127 L295,127 L315,157 L335,120 L405,114 L480,122 L488,182 L478,242 L445,307 L385,307 L300,297 L215,282 L110,262 L0,257 Z"
              className="fill-[#D4ECF8] dark:fill-[#13253A] pointer-events-none"
            />
            {/* Red Sea hint */}
            <path
              d="M425,330 L446,375 L468,420 L432,420 L414,358 Z"
              className="fill-[#CBE6F5] dark:fill-[#102032]"
            />
            {/* Tigris & Euphrates subtle river hints */}
            <path
              d="M595,55 Q645,105 680,150 Q715,205 742,275"
              fill="none"
              className="stroke-[#9AD0EC] dark:stroke-[#2D5E82]"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M555,70 Q625,130 675,190 Q715,235 742,275"
              fill="none"
              className="stroke-[#9AD0EC] dark:stroke-[#2D5E82]"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {/* Nile River */}
            <path
              d="M398,308 Q392,350 388,420"
              fill="none"
              className="stroke-[#8AC7E8] dark:stroke-[#2C6489]"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Jordan River */}
            <path
              d="M525,175 L522,200 L524,268"
              fill="none"
              className="stroke-[#7BC0E6] dark:stroke-[#3882AC]"
              strokeWidth="2.5"
            />
            {/* Sea of Galilee & Dead Sea */}
            <ellipse cx="522" cy="196" rx="5.5" ry="7.5" className="fill-[#7BC0E6] dark:fill-[#3882AC]" />
            <ellipse cx="524" cy="285" rx="6.5" ry="16" className="fill-[#64A8D1] dark:fill-[#2B6488]" />

            {/* Subtle Geographic Labels */}
            <text x="195" y="218" className="fill-[#4E86A6] dark:fill-[#7BAAC7] text-[12px] font-bold tracking-[0.2em] uppercase">
              Mediterranean Sea
            </text>
            <text x="615" y="195" className="fill-[#A58E6C] dark:fill-[#8F83A8] text-[10px] font-bold tracking-[0.14em] uppercase">
              Mesopotamia
            </text>
            <text x="342" y="362" className="fill-[#A58E6C] dark:fill-[#8F83A8] text-[10px] font-bold tracking-[0.14em] uppercase">
              Egypt
            </text>
            <text x="372" y="96" className="fill-[#A58E6C] dark:fill-[#8F83A8] text-[10px] font-bold tracking-[0.14em] uppercase">
              Asia Minor
            </text>

            {/* Paul's Mediterranean arc hint */}
            <path
              d="M525,112 Q440,120 350,145 Q295,155 245,165 Q165,130 92,120"
              fill="none"
              className="stroke-[#7515E8]/40 dark:stroke-[#C79BFF]/35"
              strokeWidth="2"
              strokeDasharray="5 5"
            />

            {/* Location Pins */}
            {filteredLocations.map((loc) => {
              const isSelected = activeLocation?.id === loc.id;
              const isHovered = hoveredId === loc.id;
              const r = isSelected ? 10 : isHovered ? 9 : 7;
              return (
                <g
                  key={loc.id}
                  onClick={() => setActiveLocation(loc)}
                  onMouseEnter={() => setHoveredId(loc.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`Explore ${loc.name}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveLocation(loc);
                    }
                  }}
                >
                  {(isSelected || isHovered) && (
                    <circle
                      cx={loc.mapX}
                      cy={loc.mapY}
                      r={16}
                      fill={loc.accentHex}
                      opacity={0.22}
                    />
                  )}
                  <circle
                    cx={loc.mapX}
                    cy={loc.mapY}
                    r={16}
                    fill="transparent"
                  />
                  <circle
                    cx={loc.mapX}
                    cy={loc.mapY}
                    r={r}
                    fill={loc.accentHex}
                    stroke="#FFFFFF"
                    strokeWidth={2.5}
                  />
                  <text
                    x={loc.mapX + (loc.labelDx ?? 0)}
                    y={loc.mapY + (loc.labelDy ?? -12)}
                    textAnchor={loc.labelAnchor ?? 'middle'}
                    className={`text-[10.5px] font-extrabold pointer-events-none [paint-order:stroke] stroke-[3px] stroke-white/95 dark:stroke-[#172133]/95 ${
                      isSelected || isHovered
                        ? 'fill-[#171321] dark:fill-white'
                        : 'fill-[#332744] dark:fill-[#F0E9FA]'
                    }`}
                  >
                    {loc.name.replace(' & Sea of Galilee', '').replace(' (Syria)', '').replace('Ancient ', '')}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Search & Region Filter Chips */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8D829E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search places, events, people, or verses (e.g. David, Paul, Ephesus)..."
            aria-label="Search biblical locations"
            className="w-full rounded-2xl border border-[#E9DDF2] dark:border-white/10 bg-white dark:bg-[#1B142C] pl-10 pr-4 py-2.5 text-sm text-[#171321] dark:text-white placeholder:text-[#968CA5] focus:outline-none focus:ring-2 focus:ring-[#7515E8]/40"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['All', ...GEOGRAPHY_REGIONS] as const).map((region) => {
            const active = selectedRegion === region;
            return (
              <button
                key={region}
                type="button"
                onClick={() => setSelectedRegion(region)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white shadow-sm'
                    : 'bg-white dark:bg-[#1B142C] border border-[#E9DDF2] dark:border-white/10 text-[#6F6580] dark:text-[#C0B4D3] hover:bg-[#F6EEFF] dark:hover:bg-white/6'
                }`}
              >
                {region}
              </button>
            );
          })}
        </div>
      </div>

      {/* Location Cards Grid */}
      {filteredLocations.length === 0 ? (
        <div className="rounded-3xl border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-8 text-center">
          <MapPin className="w-8 h-8 text-[#B2A6C4] mx-auto mb-2" />
          <p className="text-sm font-bold text-[#171321] dark:text-white">No biblical locations match your filter.</p>
          <p className="text-xs text-[#777180] dark:text-[#B8ADC9] mt-1">Try clearing your search or choosing &ldquo;All&rdquo; regions.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLocations.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => setActiveLocation(loc)}
              className="group text-left rounded-[24px] border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                      style={{ backgroundColor: loc.accentHex }}
                    >
                      <MapPin className="w-4 h-4" />
                    </span>
                    <div>
                      <h4 className="font-display text-base font-extrabold text-[#171321] dark:text-white leading-tight group-hover:text-[#7515E8] dark:group-hover:text-[#D8B4FE] transition-colors">
                        {loc.name}
                      </h4>
                      <p className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">
                        {loc.ancientTitle}
                      </p>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#51495E] dark:text-[#D2C8E2] leading-relaxed line-clamp-2">
                  {loc.description}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F3ECF7] dark:border-white/8">
                <span className="text-[11px] font-bold text-[#7515E8] dark:text-[#C79BFF]">
                  {loc.region}
                </span>
                <span className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9] tabular-nums">
                  {loc.scriptureRefs[0]}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Location Detail Modal */}
      <AnimatePresence>
        {activeLocation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
            onClick={() => setActiveLocation(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-[28px] border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0"
                    style={{ backgroundColor: activeLocation.accentHex }}
                  >
                    <MapPin className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold text-[#7515E8] dark:text-[#C79BFF]">
                      {activeLocation.region} · {activeLocation.testament}
                    </p>
                    <h3 className="font-display text-2xl font-extrabold text-[#171321] dark:text-white leading-tight">
                      {activeLocation.name}
                    </h3>
                    <p className="text-xs font-semibold text-[#777180] dark:text-[#B8ADC9]">
                      {activeLocation.ancientTitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveLocation(null)}
                  aria-label="Close location details"
                  className="p-2 rounded-full hover:bg-[#F5EEFF] dark:hover:bg-white/10 text-[#6F6580] dark:text-[#C0B4D3] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-sm text-[#3F374C] dark:text-[#E2D9EF] leading-relaxed">
                {activeLocation.description}
              </p>

              <div className="space-y-3 rounded-2xl bg-[#F9F5FC] dark:bg-white/5 p-4 border border-[#EEE5F2] dark:border-white/8">
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Biblical Significance
                  </h4>
                  <p className="mt-1 text-xs sm:text-sm text-[#3F374C] dark:text-[#D9CFE8] leading-relaxed">
                    {activeLocation.biblicalSignificance}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#EAE0F2] dark:border-white/8">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#9A5B13] dark:text-[#FCD34D]">
                    Historical Context
                  </h4>
                  <p className="mt-1 text-xs text-[#51495E] dark:text-[#CBBFD9] leading-relaxed">
                    {activeLocation.historicalContext}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[#EEE5F2] dark:border-white/10 p-3.5">
                  <h4 className="text-xs font-extrabold text-[#171321] dark:text-white mb-2">Key Events</h4>
                  <ul className="space-y-1 text-xs text-[#51495E] dark:text-[#D2C8E2]">
                    {activeLocation.keyEvents.map((ev) => (
                      <li key={ev} className="flex items-start gap-1.5">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#7515E8] shrink-0" />
                        <span>{ev}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-[#EEE5F2] dark:border-white/10 p-3.5">
                  <h4 className="text-xs font-extrabold text-[#171321] dark:text-white mb-2 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#7515E8]" /> Connected People
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {activeLocation.keyPeople.map((person) => (
                      <span
                        key={person}
                        className="rounded-full bg-[#F5EEFF] dark:bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-[#6115C7] dark:text-[#D8B4FE]"
                      >
                        {person}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-extrabold text-[#171321] dark:text-white mb-2">Key Scripture References</h4>
                <div className="flex flex-wrap gap-1.5">
                  {activeLocation.scriptureRefs.map((ref) => (
                    <span
                      key={ref}
                      className="rounded-xl border border-[#E5D7F0] dark:border-white/10 bg-[#FAF7FD] dark:bg-white/5 px-2.5 py-1 text-xs font-bold text-[#4B168D] dark:text-[#E2D2F8]"
                    >
                      {ref}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const { book, chapter } = activeLocation.readerLink;
                    setActiveLocation(null);
                    onOpenInReader(book, chapter);
                  }}
                  className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7515E8] to-[#D62BEA] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:opacity-95 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  Read {activeLocation.readerLink.book} {activeLocation.readerLink.chapter}
                </button>
                {onLaunchTrivia && (
                  <button
                    type="button"
                    onClick={() => {
                      const topic = activeLocation.triviaTopic;
                      setActiveLocation(null);
                      onLaunchTrivia(topic);
                    }}
                    className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-2xl border border-[#E5D7F0] dark:border-white/15 bg-[#FAF7FD] dark:bg-white/6 px-4 py-2.5 text-sm font-bold text-[#7515E8] dark:text-[#D8B4FE] hover:bg-[#F3E8FF] dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    Quiz This Region
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <DiscoveryMiniQuizModal
        kind="geography"
        open={quizOpen}
        onClose={() => setQuizOpen(false)}
      />
    </div>
  );
}
