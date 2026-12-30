'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { apiGet, apiPost } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { useToast } from '@/components/providers';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  Select,
  Skeleton,
  TableWrap,
  tdCls,
  thCls,
} from '@/components/ui';
import { Flag, Search, RefreshCw, Truck } from 'lucide-react';

interface Location {
  id: string;
  name_official: string;
}

interface Job {
  id: string;
  status: string;
  requested_count?: number;
  requestedCount?: number;
  restaurants_discovered: number;
  successfully_processed: number;
  duplicates_skipped: number;
  failed_records: number;
  created_at: string;
}

function AutoScoutPage() {
  const { toast } = useToast();

  const [countries, setCountries] = useState<Location[]>([]);
  const [provinces, setProvinces] = useState<Location[]>([]);
  const [cities, setCities] = useState<Location[]>([]);
  const [countryId, setCountryId] = useState<string>('');
  const [provinceId, setProvinceId] = useState<string>('');
  const [cityId, setCityId] = useState<string>('');
  const [requestedCount, setRequestedCount] = useState<string>('10');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [errorJobs, setErrorJobs] = useState<string | null>(null);
  const [loadingLocations, setLoadingLocations] = useState(false);

  const loadCountries = useCallback(async () => {
    setLoadingLocations(true);
    try {
      const countriesData = await apiGet<Location[]>('/admin/scout/countries');
      setCountries(countriesData || []);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not load countries.');
    } finally {
      setLoadingLocations(false);
    }
  }, [toast]);

  const loadProvinces = useCallback(async (cId: string) => {
    if (!cId) {
      setProvinces([]);
      setCities([]);
      return;
    }
    try {
      const provincesData = await apiGet<Location[]>(`/admin/scout/provinces/${cId}`);
      setProvinces(provincesData || []);
      setCities([]);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not load provinces.');
    }
  }, [toast]);

  const loadCities = useCallback(async (pId: string) => {
    if (!pId) {
      setCities([]);
      return;
    }
    try {
      const citiesData = await apiGet<Location[]>(`/admin/scout/cities/${pId}`);
      setCities(citiesData || []);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not load cities.');
    }
  }, [toast]);

  const loadJobs = useCallback(async (silent = false) => {
    if (!silent) setLoadingJobs(true);
    setErrorJobs(null);
    try {
      const jobsResult = await apiGet<Job[] | { jobs: Job[] }>('/admin/scout/jobs', {
        page: '1',
        limit: '50',
      });
      const list = Array.isArray(jobsResult) ? jobsResult : jobsResult?.jobs;
      setJobs(list || []);
    } catch (err) {
      setErrorJobs(err instanceof Error ? err.message : 'Could not load scouting jobs.');
    } finally {
      if (!silent) setLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    void loadCountries();
    void loadJobs();
  }, [loadCountries, loadJobs]);

  const hasRunningJob = jobs.some((j) => j.status === 'pending' || j.status === 'processing');
  useEffect(() => {
    if (!hasRunningJob) return;
    const timer = setInterval(() => void loadJobs(true), 3000);
    return () => clearInterval(timer);
  }, [hasRunningJob, loadJobs]);

  const handleStart = useCallback(async () => {
    if (!countryId) {
      toast('error', 'Select a country first');
      return;
    }
    setLoadingJobs(true);
    setErrorJobs(null);
    try {
      await apiPost('/admin/scout/jobs', {
        countryId,
        provinceId: provinceId || undefined,
        cityId: cityId || undefined,
        requestedCount: Number(requestedCount) || 10,
      });
      toast('success', 'Scouting job started');
      await loadJobs();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not start scouting job.');
    } finally {
      setLoadingJobs(false);
    }
  }, [countryId, provinceId, cityId, requestedCount, loadJobs, toast]);

  return (
    <div>
      <PageHeader
        title="Auto-Scout"
        subtitle="Automated restaurant discovery system"
        actions={
          <Button variant="secondary" size="sm" onClick={() => void loadJobs()}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        }
      />

      {/* Location selection */}
      <div className="mb-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          <div>
            <Select
              value={countryId}
              onChange={(e) => {
                setCountryId(e.target.value);
                setProvinceId('');
                setCityId('');
                void loadProvinces(e.target.value);
              }}
            >
              <option value="">Select country</option>
              {countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name_official}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Select
              value={provinceId}
              onChange={(e) => {
                setProvinceId(e.target.value);
                setCityId('');
                void loadCities(e.target.value);
              }}
            >
              <option value="">Select province/region</option>
              {provinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name_official}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Select
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
            >
              <option value="">Select city</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name_official}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {/* Scouting job form */}
      <div className="mb-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700">Number of venues</label>
            <input
              type="number"
              value={requestedCount}
              onChange={(e) => setRequestedCount(e.target.value)}
              min="1"
              max="50"
              className="w-full rounded-lg border border-stone-300 py-2 px-3 text-sm shadow-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
            />
          </div>
          <div className="flex items-end">
            <Button
              variant="primary"
              size="sm"
              onClick={() => void handleStart()}
              disabled={!countryId}
            >
              <Truck className="h-4 w-4" /> Start Scout
            </Button>
          </div>
        </div>
      </div>

      {/* Jobs list */}
      {loadingJobs ? (
        <div className="space-y-3">
          <Skeleton className="h-20" />
        </div>
      ) : errorJobs ? (
        <ErrorState message={errorJobs} onRetry={() => void loadJobs()} />
      ) : jobs.length === 0 ? (
        <EmptyState title="No scouting jobs found" message="Start a new scouting job to discover restaurants." />
      ) : (
        <TableWrap>
          <table className="w-full min-w-[860px]">
            <thead className="border-b border-stone-200 bg-stone-50">
              <tr>
                <th className={thCls}>Job</th>
                <th className={thCls}>Requested</th>
                <th className={thCls}>Discovered</th>
                <th className={thCls}>Processed</th>
                <th className={thCls}>Duplicates</th>
                <th className={thCls}>Failed</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {jobs.map((j) => (
                <tr key={j.id} className="hover:bg-stone-50">
                  <td className={tdCls}>{j.id.slice(0, 8)}...</td>
                  <td className={tdCls}>{j.requested_count ?? j.requestedCount ?? 0}</td>
                  <td className={tdCls}>{j.restaurants_discovered || 0}</td>
                  <td className={tdCls}>{j.successfully_processed || 0}</td>
                  <td className={tdCls}>{j.duplicates_skipped || 0}</td>
                  <td className={tdCls}>{j.failed_records || 0}</td>
                  <td className={tdCls}>
                    <Badge value={j.status} />
                  </td>
                  <td className={tdCls}>{fmtDate(j.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </div>
  );
}

export default function AutoScoutAdminPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64" />}>
      <AutoScoutPage />
    </Suspense>
  );
}