export default async function handler(req, res) {
  // Set CORS headers so your website can call this API
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  
  // Only allow GET requests
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Try to get cached data from Vercel's cache
  const cached = req.headers['x-vercel-cache'] || 'MISS';
  
  // If we have a cached response, return it immediately
  if (cached === 'HIT') {
    // Vercel handles this automatically when we set cache headers
  }

  try {
    // Import Firestore
    const { initializeApp, cert } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    
    // Initialize Firebase Admin (only once)
    if (!global.firebaseApp) {
      // For Vercel, we use environment variables
      // You'll add these in Step 7
      global.firebaseApp = initializeApp({
        projectId: 'reavyve-e-store',
      });
      global.firestore = getFirestore();
    }
    
    const db = global.firestore;
    
    // Fetch products from Firestore
    const productsRef = db.collection('products');
    const snapshot = await productsRef.orderBy('createdAt', 'desc').get();
    
    const products = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      products.push({
        id: doc.id,
        name: data.name || '',
        brand: data.brand || '',
        price: data.price || 0,
        old: data.oldPrice || null,
        cat: data.cat || (data.categories?.[0] || ''),
        categories: data.categories || [],
        campus: !!data.campus,
        stock: data.stock ?? 999,
        badge: data.badge || 'new',
        img: data.img || data.images?.[0] || '',
        images: data.images || [],
        description: data.description || '',
        active: data.active !== false,
        salePrice: data.salePrice || null,
        saleGroup: data.saleGroup || null,
        saleStart: data.saleStart || null,
        saleEnd: data.saleEnd || null,
        storeId: data.storeId || null,
        storeName: data.storeName || 'Reavyve',
      });
    });
    
    // Filter active products with images
    const activeProducts = products.filter(p => p.active && p.img);
    
    // Cache this response for 5 minutes (300 seconds)
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate');
    
    // Send the products
    return res.status(200).json({
      success: true,
      count: activeProducts.length,
      products: activeProducts,
      cachedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch products',
      message: error.message 
    });
  }
}