import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, FileCheck2, ShieldAlert } from 'lucide-react';
import type { ClaimStatus, StoryStage } from '../types/news';

export function StoryStageLabel({ stage }: { stage: StoryStage }) {
  switch (stage) {
    case 'verified':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#166534] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Verified
        </span>
      );
    case 'published':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D3E6E] whitespace-nowrap">
          <FileCheck2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Published
        </span>
      );
    case 'disputed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#991B1B] whitespace-nowrap">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Disputed
        </span>
      );
    case 'review':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#92400E] whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Needs review
        </span>
      );
    case 'crawled':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#524E48] whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Unverified
        </span>
      );
  }
}

export function ClaimStatusLabel({ status }: { status: ClaimStatus }) {
  switch (status) {
    case 'confirmed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#166534] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Confirmed
        </span>
      );
    case 'conflicting':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#991B1B] whitespace-nowrap">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Conflicting
        </span>
      );
    case 'unverified':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#92400E] whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          Unverified
        </span>
      );
  }
}
