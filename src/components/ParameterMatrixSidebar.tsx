import React, { useState } from 'react';
import { SystemParameters, PresetScenario, ImportedLoadProfile } from '../types/microgrid';
import {
  adjustTankForPressure,
  calculateH2TankVolumeForMass,
} from '../simulation/simulationEngine';
import {
  AlertTriangle,
  Battery,
  ChevronDown,
  ChevronRight,
  Cpu,
  Flame,
  Gauge,
  RotateCcw,
  Sliders,
  Sun,
  UploadCloud,
  Wand2,
  Zap,
} from 'lucide-react';

interface Props {
  params: SystemParameters;
  onChangeParams: (newParams: SystemParameters) => void;
  activePresetId: string;
  onSelectPreset: (presetId: string) => void;
  presets: PresetScenario[];
  onOpenAutoSizer: () => void;
  onOpenDiagram: () => void;
  onResetDefaults: () => void;
  autoRecompute: boolean;
  onToggleAutoRecompute: (val: boolean) => void;
  onCloseMobile?: () => void;
  customDatasetActive?: boolean;
  customDatasetName?: string;
  importedProfiles?: ImportedLoadProfile[];
  onSelectImportedProfile?: (profileId: string) => void;
  onOpenCsvImporter?: () => void;
  fullPage?: boolean;
}

export const ParameterMatrixSidebar: React.FC<Props> = ({
  params,
  onChangeParams,
  activePresetId,
  onSelectPreset,
  presets,
  onOpenAutoSizer,
  onOpenDiagram,
  onResetDefaults,
  autoRecompute,
  onToggleAutoRecompute,
  onCloseMobile,
  customDatasetActive = false,
  customDatasetName = '',
  importedProfiles = [],
  onSelectImportedProfile,
  onOpenCsvImporter,
  fullPage = false,
}) => {
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    solar: false,
    bess: false,
    electrolyzer: false,
    fuelcell: false,
    control: false,
  });

  const toggleSection = (key: string) => {
    setCollapsedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateNumeric = (key: keyof SystemParameters, val: number) => {
    onChangeParams({
      ...params,
      [key]: val,
    });
  };

  const updateBoolean = (key: keyof SystemParameters, val: boolean) => {
    onChangeParams({
      ...params,
      [key]: val,
    });
  };

  return (
    <aside
      className={`${
        fullPage
          ? 'w-full flex-1 bg-[#0b101c]'
          : 'w-full lg:w-80 flex-shrink-0 bg-[#0e1626] border-r border-slate-800'
      } flex flex-col h-full text-slate-200 overflow-hidden`}
    >
      {/* Sidebar Header & Scenario Selector */}
      <div
        className={`${
          fullPage
            ? 'p-3 sm:px-5 sm:py-3.5 bg-[#0a0f1b] border-b border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3 items-end'
            : 'p-3 bg-[#0a0f1b] border-b border-slate-800 space-y-2.5'
        }`}
      >
        {!fullPage && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">
                Parameter Matrix
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={onResetDefaults}
                title="Reset to engineering defaults"
                className="text-slate-400 hover:text-slate-200 p-1 hover:bg-slate-800 rounded transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              {onCloseMobile && (
                <button
                  onClick={onCloseMobile}
                  title="Close Sidebar"
                  className="lg:hidden text-slate-400 hover:text-slate-100 p-1 hover:bg-slate-800 rounded transition font-bold text-xs"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )}

        {/* Preset & Imported CSV Load Profile Selector */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400">
              Active Dataset / Load Profile
            </label>
            {onOpenCsvImporter && (
              <button
                type="button"
                onClick={onOpenCsvImporter}
                className="flex items-center gap-1 text-[10px] font-mono text-cyan-300 hover:text-white bg-cyan-950/70 hover:bg-cyan-800/70 border border-cyan-600/50 rounded px-1.5 py-0.5 transition"
                title="Import Load Profile CSV (Active Power vs Time in Hours)"
              >
                <UploadCloud className="w-3 h-3" />
                <span>Import CSV</span>
              </button>
            )}
          </div>
          <select
            value={
              customDatasetActive
                ? `custom:${
                    importedProfiles.find((p) => p.name === customDatasetName)?.id || 'active'
                  }`
                : activePresetId
            }
            onChange={(e) => {
              const v = e.target.value;
              if (v.startsWith('custom:') && onSelectImportedProfile) {
                onSelectImportedProfile(v.slice('custom:'.length));
              } else {
                onSelectPreset(v);
              }
            }}
            className="w-full bg-[#131d31] border border-slate-700 rounded px-2 py-1.5 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
          >
            {importedProfiles.length > 0 && (
              <optgroup label="Imported Load Profiles (CSV)">
                {importedProfiles.map((prof) => (
                  <option key={prof.id} value={`custom:${prof.id}`}>
                    CSV: {prof.name} ({prof.peak_kw.toFixed(2)} kW pk)
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="Built-in Benchmark Presets">
              {presets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        {/* Scale Toggle: 1:1 vs 1:10 */}
        <div className="flex items-center justify-between bg-[#131d31] p-1.5 rounded border border-slate-700/80">
          <span className="text-[11px] font-mono text-slate-300">System Scale</span>
          <div className="flex bg-[#0a0f1b] rounded p-0.5 border border-slate-800">
            <button
              onClick={() => {
                if (params.scale !== '1:1') {
                  onChangeParams({
                    ...params,
                    scale: '1:1',
                    pv_peak_kw: 12.0,
                    mppt_max_kw: 12.5,
                    bess_cap_kwh: 30.72,
                    bess_chg_max_kw: 6.0,
                    bess_dis_max_kw: 8.0,
                    elec_rated_kw: 5.0,
                    tank_volume_m3: 0.50,
                    tank_m_h2_init_kg: 0.40,
                    fc_rated_kw: 3.0,
                    fc_opt_setpoint_kw: 2.0,
                  });
                }
              }}
              className={`px-2 py-0.5 text-[10px] font-mono rounded transition ${
                params.scale === '1:1'
                  ? 'bg-cyan-600 text-white font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1:1 Microgrid
            </button>
            <button
              onClick={() => {
                if (params.scale !== '1:10') {
                  onChangeParams({
                    ...params,
                    scale: '1:10',
                    pv_peak_kw: 1.2,
                    mppt_max_kw: 1.25,
                    bess_cap_kwh: 3.072,
                    bess_chg_max_kw: 0.6,
                    bess_dis_max_kw: 0.8,
                    elec_rated_kw: 0.5,
                    tank_volume_m3: 0.05,
                    tank_m_h2_init_kg: 0.02,
                    fc_rated_kw: 0.3,
                    fc_opt_setpoint_kw: 0.2,
                  });
                }
              }}
              className={`px-2 py-0.5 text-[10px] font-mono rounded transition ${
                params.scale === '1:10'
                  ? 'bg-amber-600 text-white font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1:10 Benchtop
            </button>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className={`grid ${fullPage ? 'grid-cols-3' : 'grid-cols-2'} gap-2 pt-0.5`}>
          <button
            onClick={onOpenAutoSizer}
            className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs py-1.5 px-2 rounded shadow transition"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Auto-Size</span>
          </button>
          <button
            onClick={onOpenDiagram}
            className="flex items-center justify-center gap-1.5 bg-[#1b263b] hover:bg-[#22314d] text-slate-200 font-semibold text-xs py-1.5 px-2 rounded border border-slate-700 transition"
          >
            <Cpu className="w-3.5 h-3.5 text-amber-400" />
            <span>SLD Circuit</span>
          </button>
          {fullPage && (
            <button
              onClick={onResetDefaults}
              className="flex items-center justify-center gap-1.5 bg-[#1b263b] hover:bg-rose-950/60 text-slate-300 hover:text-rose-200 font-semibold text-xs py-1.5 px-2 rounded border border-slate-700 transition"
              title="Reset to engineering defaults"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Parameter Inputs */}
      <div
        className={`flex-1 overflow-y-auto font-mono text-xs custom-scrollbar ${
          fullPage
            ? 'p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start content-start'
            : 'p-3 space-y-3'
        }`}
      >
        {/* Branch 1: Weather & Solar PV Array */}
        <div className="border border-slate-800 rounded bg-[#0b101c] overflow-hidden">
          <button
            onClick={() => toggleSection('solar')}
            className="w-full flex items-center justify-between px-2.5 py-2 bg-[#121929] hover:bg-[#162035] text-left text-amber-400 font-bold transition"
          >
            <div className="flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5" />
              <span className="text-[11px] uppercase tracking-wide">1. Solar PV & MPPT</span>
            </div>
            {collapsedSections.solar ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
          {!collapsedSections.solar && (
            <div className="p-2.5 space-y-2 text-slate-300">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">P_pv_peak [kWp]:</span>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="100"
                  value={params.pv_peak_kw}
                  onChange={(e) => updateNumeric('pv_peak_kw', parseFloat(e.target.value) || 0)}
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-amber-300 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">P_mppt_max [kW]:</span>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="100"
                  value={params.mppt_max_kw}
                  onChange={(e) => updateNumeric('mppt_max_kw', parseFloat(e.target.value) || 0)}
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-amber-300 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">NOCT [°C]:</span>
                <input
                  type="number"
                  step="0.5"
                  value={params.noct_c}
                  onChange={(e) => updateNumeric('noct_c', parseFloat(e.target.value) || 45)}
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-slate-300 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">γ_T Temp Coeff [%/°C]:</span>
                <input
                  type="number"
                  step="0.01"
                  value={Math.round(params.gamma_t * 10000) / 100}
                  onChange={(e) =>
                    updateNumeric('gamma_t', (parseFloat(e.target.value) || -0.38) / 100.0)
                  }
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-slate-300 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">η_mppt [%]:</span>
                <input
                  type="number"
                  step="0.1"
                  min="80"
                  max="100"
                  value={Math.round(params.eta_mppt * 1000) / 10}
                  onChange={(e) =>
                    updateNumeric('eta_mppt', (parseFloat(e.target.value) || 98) / 100.0)
                  }
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-slate-300 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
          )}
        </div>

        {/* Branch 3: LiFePO4 BESS */}
        <div className="border border-slate-800 rounded bg-[#0b101c] overflow-hidden">
          <button
            onClick={() => toggleSection('bess')}
            className="w-full flex items-center justify-between px-2.5 py-2 bg-[#121929] hover:bg-[#162035] text-left text-emerald-400 font-bold transition"
          >
            <div className="flex items-center gap-1.5">
              <Battery className="w-3.5 h-3.5" />
              <span className="text-[11px] uppercase tracking-wide">
                2. {Math.round((params.bess_v_nom || 51.2) / 3.2)}S LiFePO4 BESS ({(params.bess_v_nom || 51.2)}V)
              </span>
            </div>
            {collapsedSections.bess ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
          {!collapsedSections.bess && (
            <div className="p-2.5 space-y-2 text-slate-300">
              {/* Battery Nominal Voltage Selector: 12.8V / 25.6V / 38.4V / 51.2V */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">V_bess_nom [V DC]:</span>
                  <span className="text-[10px] text-emerald-400 font-bold">
                    {Math.round((params.bess_v_nom || 51.2) / 3.2)}S Pack
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 bg-[#070b13] p-0.5 rounded border border-slate-700/80">
                  {[12.8, 25.6, 38.4, 51.2].map((vOpt) => {
                    const isSelected = Math.abs((params.bess_v_nom || 51.2) - vOpt) < 0.1;
                    return (
                      <button
                        key={vOpt}
                        type="button"
                        onClick={() => updateNumeric('bess_v_nom', vOpt)}
                        className={`py-1 rounded text-[10px] font-mono font-bold transition ${
                          isSelected
                            ? 'bg-emerald-600 text-white shadow'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
                        }`}
                        title={`${Math.round(vOpt / 3.2)}S LiFePO4 (${vOpt} V nominal)`}
                      >
                        {vOpt}V
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">E_bess_cap [kWh]:</span>
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  value={params.bess_cap_kwh}
                  onChange={(e) => updateNumeric('bess_cap_kwh', parseFloat(e.target.value) || 1)}
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-emerald-300 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div className="text-[10px] text-slate-500 text-right">
                ≈ {Math.round((params.bess_cap_kwh * 1000) / (params.bess_v_nom || 51.2))} Ah @ {(params.bess_v_nom || 51.2)}V
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">P_chg_max [kW]:</span>
                <input
                  type="number"
                  step="0.1"
                  value={params.bess_chg_max_kw}
                  onChange={(e) => updateNumeric('bess_chg_max_kw', parseFloat(e.target.value) || 0)}
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-emerald-300 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">P_dis_max [kW]:</span>
                <input
                  type="number"
                  step="0.1"
                  value={params.bess_dis_max_kw}
                  onChange={(e) => updateNumeric('bess_dis_max_kw', parseFloat(e.target.value) || 0)}
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-emerald-300 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">SoC Initial [%]:</span>
                <input
                  type="number"
                  step="1"
                  min="0"
                  max="100"
                  value={Math.round(params.soc_init * 100)}
                  onChange={(e) => updateNumeric('soc_init', (parseFloat(e.target.value) || 50) / 100.0)}
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-slate-300 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">SoC Cutoff Min [%]:</span>
                <input
                  type="number"
                  step="1"
                  min="5"
                  max="40"
                  value={Math.round(params.soc_min * 100)}
                  onChange={(e) => updateNumeric('soc_min', (parseFloat(e.target.value) || 15) / 100.0)}
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-slate-300 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">R_internal [mΩ]:</span>
                <input
                  type="number"
                  step="1"
                  min="1"
                  value={params.bess_r_internal_mohm}
                  onChange={(e) =>
                    updateNumeric('bess_r_internal_mohm', parseFloat(e.target.value) || 15)
                  }
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-slate-300 focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>
          )}
        </div>

        {/* Branch 4: PEM Electrolyzer & Tank */}
        <div className="border border-slate-800 rounded bg-[#0b101c] overflow-hidden">
          <button
            onClick={() => toggleSection('electrolyzer')}
            className="w-full flex items-center justify-between px-2.5 py-2 bg-[#121929] hover:bg-[#162035] text-left text-cyan-400 font-bold transition"
          >
            <div className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              <span className="text-[11px] uppercase tracking-wide">3. PEM Electrolyzer & H₂</span>
            </div>
            {collapsedSections.electrolyzer ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
          {!collapsedSections.electrolyzer && (
            <div className="p-2.5 space-y-2 text-slate-300">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">P_elec_rated [kW]:</span>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={params.elec_rated_kw}
                  onChange={(e) => updateNumeric('elec_rated_kw', parseFloat(e.target.value) || 0)}
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-cyan-300 focus:outline-none focus:border-cyan-400"
                />
              </div>

              {/* Quick Scaler Buttons for Electrolyzer */}
              <div className="flex items-center gap-1 flex-wrap pt-0.5">
                {[0.5, 1.0, 2.0, 5.0, 8.0, 10.0].map((kw) => (
                  <button
                    key={kw}
                    onClick={() => updateNumeric('elec_rated_kw', kw)}
                    className={`px-1.5 py-0.5 rounded text-[10px] border transition ${
                      Math.abs(params.elec_rated_kw - kw) < 0.05
                        ? 'bg-cyan-600 text-white font-bold border-cyan-400'
                        : 'bg-[#162136] hover:bg-cyan-950 text-cyan-300 border-slate-700'
                    }`}
                  >
                    {kw}kW
                  </button>
                ))}
              </div>

              {/* Auto-Match Electrolyzer to Solar Surplus Button */}
              {params.pv_peak_kw > params.elec_rated_kw * 1.5 && (
                <button
                  onClick={() => {
                    const peakSurplus = Math.max(0.5, Math.round((params.pv_peak_kw * 0.82) * 10) / 10);
                    const h2PerHourKg = (peakSurplus * 0.94) / params.sec_elec_kwh_per_kg;
                    const targetDailyH2Kg = h2PerHourKg * 5.0;
                    const targetVolL = Math.max(20, Math.ceil(calculateH2TankVolumeForMass(targetDailyH2Kg, params.tank_p_max_bar, 20.0) / 5) * 5);
                    onChangeParams({
                      ...params,
                      elec_rated_kw: peakSurplus,
                      tank_volume_m3: targetVolL / 1000.0,
                    });
                  }}
                  className="w-full flex items-center justify-center gap-1 py-1 px-1.5 bg-gradient-to-r from-cyan-700 to-teal-700 hover:from-cyan-600 hover:to-teal-600 text-white rounded text-[10px] font-bold shadow transition"
                >
                  <Zap className="w-3 h-3 text-yellow-300" />
                  <span>⚡ Match Elec ({(params.pv_peak_kw * 0.82).toFixed(1)}kW) to Solar</span>
                </button>
              )}

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Turndown k_min [%]:</span>
                <input
                  type="number"
                  step="1"
                  min="1"
                  max="20"
                  value={Math.round(params.elec_k_turndown * 100)}
                  onChange={(e) =>
                    updateNumeric('elec_k_turndown', (parseFloat(e.target.value) || 7) / 100.0)
                  }
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-slate-300 focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">SEC [kWh/kg H₂]:</span>
                <input
                  type="number"
                  step="0.5"
                  min="40"
                  max="70"
                  value={params.sec_elec_kwh_per_kg}
                  onChange={(e) =>
                    updateNumeric('sec_elec_kwh_per_kg', parseFloat(e.target.value) || 52)
                  }
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-slate-300 focus:outline-none focus:border-cyan-400"
                />
              </div>
              {/* Pressure Class Selector */}
              <div className="space-y-1.5 pt-1 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-300 font-semibold">Pressure Tier:</span>
                  <select
                    value={params.tank_p_max_bar}
                    onChange={(e) => {
                      const newP = parseFloat(e.target.value) || 30;
                      const updates = adjustTankForPressure(newP, params);
                      onChangeParams({
                        ...params,
                        ...updates,
                      });
                    }}
                    className="bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-sky-300 font-bold focus:outline-none focus:border-cyan-400"
                  >
                    <option value={1}>1 bar (Atmospheric Gas Holder)</option>
                    <option value={10}>10 bar (Low-P Buffer)</option>
                    <option value={30}>30 bar (Direct PEM / Metal Hydride)</option>
                    <option value={200}>200 bar (Industrial Cylinder)</option>
                    <option value={350}>350 bar (Type IV Stationary)</option>
                    <option value={700}>700 bar (Type IV Mobility)</option>
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">Custom P_max [bar]:</span>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max="1000"
                    value={params.tank_p_max_bar}
                    onChange={(e) => {
                      const newP = parseFloat(e.target.value) || 30;
                      const updates = adjustTankForPressure(newP, params);
                      onChangeParams({
                        ...params,
                        ...updates,
                      });
                    }}
                    className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-sky-300 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              {/* Tank Volume */}
              <div className="space-y-1 pt-1 border-t border-slate-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">Geometric Vol [L]:</span>
                  <input
                    type="number"
                    step="10"
                    min="1"
                    value={Math.round(params.tank_volume_m3 * 1000)}
                    onChange={(e) =>
                      updateNumeric('tank_volume_m3', (parseFloat(e.target.value) || 500) / 1000.0)
                    }
                    className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-cyan-300 font-bold focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                  <span>Physical m³:</span>
                  <span className="text-slate-400">{params.tank_volume_m3.toFixed(3)} m³</span>
                </div>
                <div className="bg-[#0b1424] p-1.5 rounded border border-sky-950 flex items-center justify-between text-[10px] font-mono">
                  <span className="text-slate-400">Storage Capacity:</span>
                  <span className="text-sky-300 font-bold">
                    {(
                      ((params.tank_p_max_bar * 1e5 * params.tank_volume_m3) /
                        ((1.0 + 0.0006 * params.tank_p_max_bar) * 8.3144626 * 293.15) *
                        2.016) /
                      1000.0
                    ).toFixed(3)}{' '}
                    kg H₂
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-400">Initial H₂ Mass [kg]:</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={params.tank_m_h2_init_kg}
                  onChange={(e) =>
                    updateNumeric('tank_m_h2_init_kg', parseFloat(e.target.value) || 0)
                  }
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-slate-300 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>
          )}
        </div>

        {/* Branch 5: PEM Fuel Cell */}
        <div className="border border-slate-800 rounded bg-[#0b101c] overflow-hidden">
          <button
            onClick={() => toggleSection('fuelcell')}
            className="w-full flex items-center justify-between px-2.5 py-2 bg-[#121929] hover:bg-[#162035] text-left text-purple-400 font-bold transition"
          >
            <div className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              <span className="text-[11px] uppercase tracking-wide">4. PEM Fuel Cell Stack</span>
            </div>
            {collapsedSections.fuelcell ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
          {!collapsedSections.fuelcell && (
            <div className="p-2.5 space-y-2 text-slate-300">
              {/* Optional Fuel Cell Toggle */}
              <div className="pb-2 border-b border-slate-800/80 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] text-purple-300 font-medium flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={params.fc_enabled !== false}
                      onChange={(e) =>
                        onChangeParams({
                          ...params,
                          fc_enabled: e.target.checked,
                        })
                      }
                      className="accent-purple-400 rounded cursor-pointer"
                    />
                    <span>Fuel Cell System (Optional)</span>
                  </label>
                  <span
                    className={`text-[9.5px] font-mono px-1.5 py-0.5 rounded font-bold ${
                      params.fc_enabled !== false
                        ? 'bg-purple-950/80 text-purple-300 border border-purple-800'
                        : 'bg-amber-950/80 text-amber-300 border border-amber-800'
                    }`}
                  >
                    {params.fc_enabled !== false ? 'ENABLED' : 'P2G MODE'}
                  </span>
                </div>
                <p className="text-[9.5px] text-slate-400/80 italic pl-1 leading-tight">
                  {params.fc_enabled !== false
                    ? 'Re-electrifies stored H₂ when BESS reaches trigger threshold.'
                    : 'Fuel Cell omitted. Standalone Power-to-Gas (P2G) mode. Evening deficit covered by BESS only.'}
                </p>
              </div>

              <div className={`space-y-2 ${params.fc_enabled === false ? 'opacity-40 pointer-events-none' : ''}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">P_fc_rated [kW]:</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    disabled={params.fc_enabled === false}
                    value={params.fc_rated_kw}
                    onChange={(e) => updateNumeric('fc_rated_kw', parseFloat(e.target.value) || 0)}
                    className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-purple-300 focus:outline-none focus:border-purple-400"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">P_fc_opt [kW]:</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    disabled={params.fc_enabled === false}
                    value={params.fc_opt_setpoint_kw}
                    onChange={(e) =>
                      updateNumeric('fc_opt_setpoint_kw', parseFloat(e.target.value) || 0)
                    }
                    className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-purple-300 focus:outline-none focus:border-purple-400"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">η_fc_stack [%]:</span>
                  <input
                    type="number"
                    step="1"
                    min="30"
                    max="70"
                    disabled={params.fc_enabled === false}
                    value={Math.round(params.eta_fc_stack * 100)}
                    onChange={(e) =>
                      updateNumeric('eta_fc_stack', (parseFloat(e.target.value) || 52) / 100.0)
                    }
                    className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-slate-300 focus:outline-none focus:border-purple-400"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">η_fc_boost [%]:</span>
                  <input
                    type="number"
                    step="1"
                    min="80"
                    max="99"
                    disabled={params.fc_enabled === false}
                    value={Math.round(params.eta_fc_dcdc * 100)}
                    onChange={(e) =>
                      updateNumeric('eta_fc_dcdc', (parseFloat(e.target.value) || 95) / 100.0)
                    }
                    className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-slate-300 focus:outline-none focus:border-purple-400"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Control State Machine Thresholds */}
        <div className="border border-slate-800 rounded bg-[#0b101c] overflow-hidden">
          <button
            onClick={() => toggleSection('control')}
            className="w-full flex items-center justify-between px-2.5 py-2 bg-[#121929] hover:bg-[#162035] text-left text-slate-300 font-bold transition"
          >
            <div className="flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-[11px] uppercase tracking-wide">5. Hysteresis Thresholds</span>
            </div>
            {collapsedSections.control ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
          {!collapsedSections.control && (
            <div className="p-2.5 space-y-2 text-slate-300">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">FC Latch ON SoC [%]:</span>
                <input
                  type="number"
                  step="1"
                  min="10"
                  max="40"
                  value={Math.round(params.soc_fc_trigger_on * 100)}
                  onChange={(e) =>
                    updateNumeric('soc_fc_trigger_on', (parseFloat(e.target.value) || 25) / 100.0)
                  }
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-purple-300 focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">FC Latch OFF SoC [%]:</span>
                <input
                  type="number"
                  step="1"
                  min="20"
                  max="60"
                  value={Math.round(params.soc_fc_trigger_off * 100)}
                  onChange={(e) =>
                    updateNumeric('soc_fc_trigger_off', (parseFloat(e.target.value) || 35) / 100.0)
                  }
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-purple-300 focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Absorption Taper [%]:</span>
                <input
                  type="number"
                  step="1"
                  min="70"
                  max="98"
                  value={Math.round(params.soc_absorption_taper * 100)}
                  onChange={(e) =>
                    updateNumeric(
                      'soc_absorption_taper',
                      (parseFloat(e.target.value) || 90) / 100.0
                    )
                  }
                  className="w-20 bg-[#162136] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-emerald-300 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Controls: Live Recalculation Checkbox */}
      <div className="p-3 bg-[#0a0f1b] border-t border-slate-800 flex items-center justify-between">
        <label className="flex items-center gap-2 cursor-pointer text-xs font-mono text-slate-300">
          <input
            type="checkbox"
            checked={autoRecompute}
            onChange={(e) => onToggleAutoRecompute(e.target.checked)}
            className="w-3.5 h-3.5 rounded bg-slate-900 border-slate-700 text-cyan-600 focus:ring-0"
          />
          <span>Instant Solver Re-run</span>
        </label>
        <span className="text-[10px] text-slate-500 font-mono">15m dt = 0.25h</span>
      </div>
    </aside>
  );
};
