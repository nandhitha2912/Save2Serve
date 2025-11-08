"use client";
import { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { useSupabaseAuth } from '../hooks/useSupabaseAuth';
import { IconCircleCheck, IconCircleX, IconHeartHandshake } from '@tabler/icons-react';
import './SustainabilityStats.css'; 
interface Stats {
  user_id: string;
  items_waste_prevented: number; 
  items_waste_incurred: number;   
  total_consumed: number;
  total_transferred: number;
  efficiency_percentage: number;
}
export default function SustainabilityStats({ refreshKey }: { refreshKey: number }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useSupabaseAuth();

  useEffect(() => {
    if (!user) return;

    const fetchStats = async () => {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('sustainable_impact_view')
        .select('*')
        .eq('user_id', user.id) 
        .maybeSingle(); 

      if (error) {
        console.error("Error fetching sustainability stats:", error);
      } else {
        setStats(data);
      }
      setLoading(false);
    };

    fetchStats();
  }, [user, refreshKey]); 

  if (loading) {
    return <div className="stats-card stats-loading">Loading stats...</div>;
  }

  if (!stats) {
    return <div className="stats-card stats-loading">No stats to display yet.</div>;
  }

  return (
    <div className="stats-card">
      <h3 className="stats-title">My Sustainability Impact</h3>
      <div className="stats-grid">
        
        <div className="stat-item consumed">
          <IconCircleCheck size={24} />
          <div>
            <strong>{stats.items_waste_prevented || 0}</strong>
            <span>Items Prevented</span>
          </div>
        </div>

        <div className="stat-item wasted">
          <IconCircleX size={24} />
          <div>
            <strong>{stats.items_waste_incurred || 0}</strong>
            <span>Items Wasted</span>
          </div>
        </div>

        <div className="stat-item efficiency">
          <IconHeartHandshake size={24} />
          <div>
            <strong>{Math.round(stats.efficiency_percentage || 0)}%</strong>
            <span>Efficiency</span>
          </div>
        </div>

      </div>
      <p className="stats-footer">
        You've consumed <strong>{stats.total_consumed || 0}</strong> items and shared <strong>{stats.total_transferred || 0}</strong>. Keep it up!
      </p>
    </div>
  );
}

