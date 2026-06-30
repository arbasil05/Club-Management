import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { clubService } from '../../services/clubService.js';
import { dashboardService } from '../../services/dashboardService.js';
import { Card, Badge, Input, Button, Skeleton, EmptyState, ErrorState } from '../../components/UI.jsx';
import { Users, Shield, Search } from 'lucide-react';

const Members = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedDept, setSelectedDept] = useState('All');
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // 1. Fetch dashboard stats for member count
  const { data: dashResponse, isLoading: dashLoading } = useQuery({
    queryKey: ['headDashboard'],
    queryFn: dashboardService.getHeadDashboard,
  });

  // 2. Fetch actual club members list
  const { data: membersResponse, isLoading: membersLoading, error: membersError, refetch } = useQuery({
    queryKey: ['clubMembersList', user?.club],
    queryFn: () => clubService.getClubMembers(user.club, { page: 1, limit: 1000 }),
    enabled: !!user?.club,
  });

  // Reset page to 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedYear, selectedDept]);

  if (dashLoading || membersLoading) {
    return (
      <div className="space-y-5">
        <Skeleton variant="title" className="w-48" />
        <Skeleton variant="card" className="h-48" />
      </div>
    );
  }

  if (membersError) {
    return <ErrorState message={membersError.message} onRetry={refetch} />;
  }

  const { club = {}, statistics = {} } = dashResponse?.data || {};
  const members = membersResponse?.data || [];

  // Extract unique departments from members list
  const departments = ['All', ...new Set(members.map(m => m.department).filter(Boolean))];

  // Client-side filtering logic
  const filteredMembers = members.filter((member) => {
    const matchesSearch = 
      !search ||
      member.name?.toLowerCase().includes(search.toLowerCase()) ||
      member.reg_no?.toLowerCase().includes(search.toLowerCase()) ||
      member.department?.toLowerCase().includes(search.toLowerCase()) ||
      member.phone?.toLowerCase().includes(search.toLowerCase());

    const matchesYear = selectedYear === 'All' || member.year === parseInt(selectedYear);
    const matchesDept = selectedDept === 'All' || member.department === selectedDept;

    return matchesSearch && matchesYear && matchesDept;
  });

  // Calculate pagination
  const totalPages = Math.ceil(filteredMembers.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredMembers.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight font-linear-display text-ink mb-0.5">
            Club Members
          </h1>
          <p className="text-[13px] text-ink-subtle">Browse active student roster and organization representatives</p>
        </div>
        <Badge variant="info">{statistics.members || members.length} members</Badge>
      </div>

      {/* Representative Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="flex items-start gap-3.5 p-4">
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <Shield size={16} />
          </div>
          <div>
            <span className="text-[11px] font-medium text-primary font-linear-mono block">Overall Representative</span>
            <h3 className="text-[15px] font-semibold text-ink mt-0.5">{user?.name}</h3>
            <p className="text-[12px] text-ink-subtle mt-0.5">{user?.reg_no} • {user?.department}</p>
          </div>
        </Card>

        <Card className="flex items-start gap-3.5 p-4">
          <div className="w-9 h-9 rounded-full bg-semantic-success/10 flex items-center justify-center text-semantic-success shrink-0">
            <Users size={16} />
          </div>
          <div>
            <span className="text-[11px] font-medium text-semantic-success font-linear-mono block">Club Organization</span>
            <h3 className="text-[15px] font-semibold text-ink mt-0.5">{club.name || 'Testing Club'}</h3>
            <p className="text-[12px] text-ink-subtle mt-0.5">Capacity Limit: {club.capacity || 'Unlimited'} Students</p>
          </div>
        </Card>
      </div>

      {/* Search and Filters Controls */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="w-full md:w-80 relative">
          <Input
            placeholder="Search by name, reg no, dept..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
          <Search size={14} className="absolute left-3 top-[11px] text-ink-tertiary pointer-events-none" />
        </div>
        
        <div className="flex items-center gap-2 w-full md:w-auto">
          {/* Year Filter */}
          <select 
            value={selectedYear} 
            onChange={(e) => setSelectedYear(e.target.value)}
            className="bg-surface-3 border border-hairline rounded px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:border-primary transition-colors flex-1 md:flex-initial"
          >
            <option value="All" className="bg-surface-3 text-ink">All Years</option>
            <option value="1" className="bg-surface-3 text-ink">1st Year</option>
            <option value="2" className="bg-surface-3 text-ink">2nd Year</option>
            <option value="3" className="bg-surface-3 text-ink">3rd Year</option>
            <option value="4" className="bg-surface-3 text-ink">4th Year</option>
          </select>

          {/* Department Filter */}
          <select 
            value={selectedDept} 
            onChange={(e) => setSelectedDept(e.target.value)}
            className="bg-surface-3 border border-hairline rounded px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:border-primary transition-colors flex-1 md:flex-initial"
          >
            <option value="All" className="bg-surface-3 text-ink">All Depts</option>
            {departments.filter(d => d !== 'All').map((dept) => (
              <option key={dept} value={dept} className="bg-surface-3 text-ink">{dept}</option>
            ))}
          </select>

          {(search || selectedYear !== 'All' || selectedDept !== 'All') && (
            <Button 
              variant="secondary" 
              size="xs" 
              onClick={() => {
                setSearch('');
                setSelectedYear('All');
                setSelectedDept('All');
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Roster Listing */}
      <Card className="p-4 space-y-4">
        <h3 className="text-[13px] font-medium text-ink-subtle border-b border-hairline pb-2">
          Active roster ({filteredMembers.length} listed)
        </h3>

        {filteredMembers.length === 0 ? (
          <EmptyState
            title="No members match filters"
            description="Try modifying your search query or reset the filters."
            icon={Users}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-medium text-ink-tertiary font-linear-mono">
                  <th className="py-2 px-3">Name</th>
                  <th className="py-2 px-3">Reg No</th>
                  <th className="py-2 px-3">Department</th>
                  <th className="py-2 px-3 text-center">Year</th>
                  <th className="py-2 px-3">Phone</th>
                  <th className="py-2 px-3 text-right">Gender</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.map((member, idx) => (
                  <tr key={idx} className="border-b border-hairline/50 hover:bg-surface-2/30 transition-colors">
                    <td className="px-3 py-2.5 font-medium text-ink flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-surface-3 flex items-center justify-center font-bold text-[10px] text-primary shrink-0">
                        {member.name?.[0]}
                      </div>
                      {member.name}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-linear-mono text-ink-subtle">{member.reg_no}</td>
                    <td className="px-3 py-2.5 text-ink-muted text-xs">{member.department}</td>
                    <td className="px-3 py-2.5 text-ink-muted text-center text-xs">
                      {member.year === 1 ? '1st' : member.year === 2 ? '2nd' : member.year === 3 ? '3rd' : `${member.year}th`} Year
                    </td>
                    <td className="px-3 py-2.5 text-xs font-linear-mono text-ink-subtle">{member.phone}</td>
                    <td className="px-3 py-2.5 text-ink-muted text-right text-xs">
                      <Badge variant="secondary" className="capitalize text-[10px]">{member.gender}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between border-t border-hairline pt-3 mt-4 gap-2">
            <span className="text-[12px] text-ink-muted">
              Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredMembers.length)} of {filteredMembers.length} members
            </span>
            <div className="flex items-center gap-2">
              <Button 
                variant="secondary" 
                size="xs" 
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => prev - 1)}
              >
                Prev
              </Button>
              <span className="text-[12px] text-ink-tertiary font-linear-mono">
                {currentPage} / {totalPages}
              </span>
              <Button 
                variant="secondary" 
                size="xs" 
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => prev + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

    </div>
  );
};

export default Members;
