import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/app/supabase';

export async function GET(request: NextRequest) {
  try {
    // Check for authentication
    const { searchParams } = new URL(request.url);
    const apiKey = searchParams.get('apiKey');
    
    if (apiKey !== process.env.EXPIRY_CHECK_API_KEY) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Get current date and date 3 days from now
    const today = new Date();
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(today.getDate() + 3);
    
    // Query for items expiring in the next 3 days
    const { data: expiringItems, error } = await supabase
      .from('food_items')
      .select('id, name, expiryDate, userId')
      .gte('expiryDate', today.toISOString())
      .lte('expiryDate', threeDaysFromNow.toISOString());
    
    if (error) {
      console.error('Database query error:', error);
      return NextResponse.json(
        { error: 'Failed to query database' },
        { status: 500 }
      );
    }
    
    if (!expiringItems || expiringItems.length === 0) {
      return NextResponse.json({ message: 'No expiring items found' });
    }
    
    // Group items by user for notifications
    const userItems: Record<string, any[]> = {};
    
    expiringItems.forEach(item => {
      if (!userItems[item.userId]) {
        userItems[item.userId] = [];
      }
      userItems[item.userId].push({
        id: item.id,
        name: item.name,
        expiryDate: item.expiryDate
      });
    });
    
    // In a real implementation, you would send emails here
    // For now, we'll just return the data
    
    return NextResponse.json({
      message: 'Expiry check completed',
      userItems
    });
    
  } catch (error) {
    console.error('Expiry check error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}