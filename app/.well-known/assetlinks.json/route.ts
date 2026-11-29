import { NextResponse } from 'next/server';
import { buildAndroidAssetLinks } from '../../../lib/androidAssetLinks.cjs';

export const dynamic = 'force-static';

export function GET() {
  return NextResponse.json(buildAndroidAssetLinks(), {
    headers: { 'Cache-Control': 'public, max-age=300' }
  });
}
