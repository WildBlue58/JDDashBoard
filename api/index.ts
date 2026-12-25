import type { IncomingMessage, ServerResponse } from 'node:http';
import JDDataService from '../server/jdDataService.js';

const INTERNAL_PATH_PARAM = '__jd_path';

type DashboardGlobal = typeof globalThis & {
    __jdDashboardService?: JDDataService;
};

interface ApiResult {
    status: number;
    body: unknown;
}

const dashboardGlobal = globalThis as DashboardGlobal;
const jdService = dashboardGlobal.__jdDashboardService ?? new JDDataService();
dashboardGlobal.__jdDashboardService = jdService;

function sendJson(response: ServerResponse, status: number, body: unknown): void {
    response.statusCode = status;
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.end(JSON.stringify(body));
}

function resolveRoute(request: IncomingMessage): string {
    const parsed = new URL(request.url ?? '/', 'http://vercel.internal');
    const rewrittenPath = parsed.searchParams.get(INTERNAL_PATH_PARAM);
    const rawPath = rewrittenPath !== null
        ? rewrittenPath
        : parsed.pathname.replace(/^\/api(?=\/|$)/, '');
    const trimmed = rawPath.replace(/^\/+|\/+$/g, '');
    return trimmed ? '/' + trimmed.toLowerCase() : '/';
}

async function dispatch(method: string, route: string): Promise<ApiResult> {
    if (method === 'GET' && route === '/sales/total') {
        const total = jdService.getCachedData().sales || Math.floor(Math.random() * 2000000) + 3000000;
        return { status: 200, body: { total } };
    }

    if (method === 'GET' && route === '/sales/categories') {
        const cachedData = jdService.getCachedData();
        const categories = cachedData.categories.length > 0
            ? cachedData.categories
            : jdService.getDefaultCategoryData();
        return { status: 200, body: categories };
    }

    if (method === 'GET' && route === '/sales/trend') {
        const cachedData = jdService.getCachedData();
        const trend = cachedData.trend ?? jdService.generateTrendData();
        return { status: 200, body: trend };
    }

    if (method === 'GET' && route === '/products/top10') {
        const cachedData = jdService.getCachedData();
        const products = cachedData.products.length > 0
            ? cachedData.products
            : jdService.getDefaultProductData();
        return { status: 200, body: products };
    }

    if (method === 'GET' && route === '/users/distribution') {
        const cachedData = jdService.getCachedData();
        const regions = cachedData.regions && cachedData.regions.length > 0
            ? cachedData.regions
            : jdService.getJDRegionData();
        return { status: 200, body: regions };
    }

    if (method === 'GET' && route === '/status') {
        const cachedData = jdService.getCachedData();
        return {
            status: 200,
            body: {
                lastUpdate: cachedData.updateTime,
                hasData: {
                    categories: cachedData.categories.length > 0,
                    products: cachedData.products.length > 0,
                    sales: cachedData.sales > 0
                }
            }
        };
    }

    if (route === '/refresh') {
        if (method !== 'POST') {
            return { status: 405, body: { success: false, message: 'Method Not Allowed' } };
        }

        await jdService.updateAllData();
        return {
            status: 200,
            body: {
                success: true,
                message: '数据刷新成功',
                updateTime: new Date().toLocaleString('zh-CN')
            }
        };
    }

    return { status: 404, body: { success: false, message: 'Not Found' } };
}

export default async function handler(request: IncomingMessage, response: ServerResponse): Promise<void> {
    response.setHeader('Access-Control-Allow-Origin', '*');
    response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');

    if ((request.method ?? 'GET').toUpperCase() === 'OPTIONS') {
        response.statusCode = 204;
        response.end();
        return;
    }

    try {
        const method = (request.method ?? 'GET').toUpperCase();
        const result = await dispatch(method, resolveRoute(request));
        sendJson(response, result.status, result.body);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        sendJson(response, 500, { success: false, message: 'API 处理失败: ' + message });
    }
}
