// Worker ساده برای سرو کردن فایل‌های ایستای وب‌سایت و برنامه
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request)
  },
}
