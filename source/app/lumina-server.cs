using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;

class LuminaServer
{
    static string root = "";
    static int port = 41873;
    static bool openBrowserFlag = false;
    static string logFile = "";

    static void Log(string message)
    {
        try { File.AppendAllText(logFile, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + " " + message + Environment.NewLine, Encoding.UTF8); }
        catch (Exception) { }
    }

    static int Main(string[] args)
    {
        string exeDir = Path.GetDirectoryName(Path.GetFullPath(Assembly.GetExecutingAssembly().Location));
        root = exeDir;
        for (int i = 0; i < args.Length; i++)
        {
            if (args[i] == "--root" && i + 1 < args.Length) root = args[++i];
            else if (args[i] == "--port" && i + 1 < args.Length) int.TryParse(args[++i], out port);
            else if (args[i] == "--open") openBrowserFlag = true;
        }
        root = Path.GetFullPath(root);
        string baseDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "LuminaAI");
        try { Directory.CreateDirectory(baseDir); } catch (Exception) { }
        logFile = Path.Combine(baseDir, "server.log");
        try
        {
            TcpListener listener = new TcpListener(IPAddress.Loopback, port);
            listener.Start(64);
            Log("started root=" + root + " port=" + port);
            if (openBrowserFlag) OpenBrowser();
            while (true)
            {
                TcpClient client = listener.AcceptTcpClient();
                ThreadPool.QueueUserWorkItem(HandleClient, client);
            }
        }
        catch (SocketException ex)
        {
            Log("bind error " + ex.SocketErrorCode + ": " + ex.Message);
            if (openBrowserFlag)
            {
                try { OpenBrowser(); } catch (Exception e) { Log("open browser error: " + e.Message); }
            }
            return 0;
        }
        catch (Exception ex)
        {
            Log("fatal: " + ex.ToString());
            return 1;
        }
    }

    static void OpenBrowser()
    {
        string url = "http://127.0.0.1:" + port + "/?llm=1";
        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string profile = Path.Combine(local, "LuminaAI", "ProfileLLM");
        try { Directory.CreateDirectory(profile); } catch (Exception) { }
        string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        string pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
        List<string> candidates = new List<string>();
        candidates.Add(Path.Combine(pf86, @"Microsoft\Edge\Application\msedge.exe"));
        candidates.Add(Path.Combine(pf, @"Microsoft\Edge\Application\msedge.exe"));
        candidates.Add(Path.Combine(pf, @"Google\Chrome\Application\chrome.exe"));
        candidates.Add(Path.Combine(pf86, @"Google\Chrome\Application\chrome.exe"));
        candidates.Add(Path.Combine(local, @"Google\Chrome\Application\chrome.exe"));
        candidates.Add(Path.Combine(pf, @"Yandex\YandexBrowser\Application\browser.exe"));
        candidates.Add(Path.Combine(pf86, @"Yandex\YandexBrowser\Application\browser.exe"));
        candidates.Add(Path.Combine(local, @"Yandex\YandexBrowser\Application\browser.exe"));
        string browser = null;
        for (int i = 0; i < candidates.Count; i++)
        {
            if (File.Exists(candidates[i])) { browser = candidates[i]; break; }
        }
        if (browser != null)
        {
            string arguments = "--app=\"" + url + "\" --user-data-dir=\"" + profile + "\" --no-first-run --no-default-browser-check --window-size=1440,900 --start-fullscreen";
            ProcessStartInfo info = new ProcessStartInfo(browser, arguments);
            info.UseShellExecute = false;
            Process.Start(info);
            Log("opened app window in " + browser);
        }
        else
        {
            Process.Start(url);
            Log("opened default browser");
        }
    }

    static string ReadHeaders(NetworkStream ns)
    {
        byte[] buffer = new byte[16384];
        int count = 0;
        while (count < buffer.Length)
        {
            int b = ns.ReadByte();
            if (b < 0) break;
            buffer[count++] = (byte)b;
            if (count >= 4 && buffer[count - 4] == 13 && buffer[count - 3] == 10 && buffer[count - 2] == 13 && buffer[count - 1] == 10) break;
        }
        if (count == 0) return null;
        return Encoding.UTF8.GetString(buffer, 0, count);
    }

    static string Mime(string file)
    {
        string ext = Path.GetExtension(file).ToLowerInvariant();
        switch (ext)
        {
            case ".html": case ".htm": return "text/html; charset=utf-8";
            case ".js": case ".mjs": case ".cjs": return "text/javascript; charset=utf-8";
            case ".css": return "text/css; charset=utf-8";
            case ".json": case ".webmanifest": return "application/json; charset=utf-8";
            case ".wasm": return "application/wasm";
            case ".png": return "image/png";
            case ".jpg": case ".jpeg": return "image/jpeg";
            case ".svg": return "image/svg+xml";
            case ".ico": return "image/x-icon";
            case ".txt": return "text/plain; charset=utf-8";
            default: return "application/octet-stream";
        }
    }

    static void WriteSimple(NetworkStream ns, string status, string contentType, string body)
    {
        byte[] bytes = Encoding.UTF8.GetBytes(body);
        string head = "HTTP/1.1 " + status + "\r\nContent-Type: " + contentType + "\r\nContent-Length: " + bytes.Length + "\r\nConnection: close\r\n\r\n";
        byte[] headBytes = Encoding.ASCII.GetBytes(head);
        ns.Write(headBytes, 0, headBytes.Length);
        ns.Write(bytes, 0, bytes.Length);
    }

    static void HandleClient(object state)
    {
        TcpClient client = (TcpClient)state;
        try
        {
            client.ReceiveTimeout = 15000;
            client.SendTimeout = 120000;
            using (NetworkStream ns = client.GetStream())
            {
                string header = ReadHeaders(ns);
                if (header == null) return;
                string[] lines = header.Split(new string[] { "\r\n" }, StringSplitOptions.None);
                if (lines.Length == 0) return;
                string[] req = lines[0].Split(' ');
                if (req.Length < 2) { WriteSimple(ns, "400 Bad Request", "text/plain; charset=utf-8", "Bad Request"); return; }
                string method = req[0].ToUpperInvariant();
                if (method != "GET" && method != "HEAD") { WriteSimple(ns, "405 Method Not Allowed", "text/plain; charset=utf-8", "Method Not Allowed"); return; }

                string rawTarget = req[1];
                int q = rawTarget.IndexOf('?');
                if (q >= 0) rawTarget = rawTarget.Substring(0, q);
                string pathPart;
                try { pathPart = Uri.UnescapeDataString(rawTarget); }
                catch (Exception) { WriteSimple(ns, "400 Bad Request", "text/plain; charset=utf-8", "Bad Request"); return; }
                if (pathPart == "/__health") { WriteSimple(ns, "200 OK", "text/plain; charset=utf-8", "LUMINA server OK"); return; }
                if (pathPart.EndsWith("/")) pathPart += "index.html";

                string relative = pathPart.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
                string rootPrefix = root.EndsWith(Path.DirectorySeparatorChar.ToString()) ? root : root + Path.DirectorySeparatorChar;
                string file;
                try { file = Path.GetFullPath(Path.Combine(root, relative)); }
                catch (Exception) { WriteSimple(ns, "400 Bad Request", "text/plain; charset=utf-8", "Bad Request"); return; }
                if (!file.StartsWith(rootPrefix, StringComparison.OrdinalIgnoreCase))
                {
                    WriteSimple(ns, "403 Forbidden", "text/plain; charset=utf-8", "Forbidden");
                    return;
                }
                if (!File.Exists(file))
                {
                    WriteSimple(ns, "404 Not Found", "text/plain; charset=utf-8", "Not Found");
                    return;
                }

                FileInfo fi = new FileInfo(file);
                long size = fi.Length;
                long start = 0;
                long end = size - 1;
                bool partial = false;
                bool invalidRange = false;
                string rangeHeader = null;
                for (int i = 1; i < lines.Length; i++)
                {
                    int colon = lines[i].IndexOf(':');
                    if (colon > 0 && lines[i].Substring(0, colon).Trim().Equals("Range", StringComparison.OrdinalIgnoreCase))
                    {
                        rangeHeader = lines[i].Substring(colon + 1).Trim();
                    }
                }
                if (rangeHeader != null && rangeHeader.StartsWith("bytes=", StringComparison.OrdinalIgnoreCase) && size > 0)
                {
                    string spec = rangeHeader.Substring(6).Trim();
                    int comma = spec.IndexOf(',');
                    if (comma >= 0) spec = spec.Substring(0, comma);
                    int dash = spec.IndexOf('-');
                    if (dash >= 0)
                    {
                        string a = spec.Substring(0, dash).Trim();
                        string b = spec.Substring(dash + 1).Trim();
                        long v1 = 0;
                        long v2 = 0;
                        if (a.Length == 0)
                        {
                            if (long.TryParse(b, out v2) && v2 > 0)
                            {
                                start = Math.Max(0, size - v2);
                                end = size - 1;
                                partial = true;
                            }
                            else invalidRange = true;
                        }
                        else if (long.TryParse(a, out v1))
                        {
                            start = v1;
                            if (b.Length == 0) end = size - 1;
                            else if (long.TryParse(b, out v2)) end = Math.Min(size - 1, v2);
                            else invalidRange = true;
                            if (!invalidRange)
                            {
                                if (start < 0 || start >= size || end < start) invalidRange = true;
                                else partial = true;
                            }
                        }
                        else invalidRange = true;
                    }
                    else invalidRange = true;
                }
                if (invalidRange)
                {
                    string head416 = "HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */" + size + "\r\nContent-Length: 0\r\nConnection: close\r\n\r\n";
                    byte[] h416 = Encoding.ASCII.GetBytes(head416);
                    ns.Write(h416, 0, h416.Length);
                    return;
                }

                long length = size == 0 ? 0 : end - start + 1;
                StringBuilder sb = new StringBuilder();
                sb.Append(partial ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
                sb.Append("Content-Type: ").Append(Mime(file)).Append("\r\n");
                sb.Append("Content-Length: ").Append(length).Append("\r\n");
                if (partial) sb.Append("Content-Range: bytes ").Append(start).Append("-").Append(end).Append("/").Append(size).Append("\r\n");
                sb.Append("Accept-Ranges: bytes\r\n");
                sb.Append("Cross-Origin-Opener-Policy: same-origin\r\n");
                sb.Append("Cross-Origin-Embedder-Policy: require-corp\r\n");
                sb.Append("Cross-Origin-Resource-Policy: same-origin\r\n");
                sb.Append("Cache-Control: no-cache\r\n");
                sb.Append("Connection: close\r\n\r\n");
                byte[] headBytes = Encoding.ASCII.GetBytes(sb.ToString());
                ns.Write(headBytes, 0, headBytes.Length);
                if (method == "HEAD" || length == 0) return;

                using (FileStream fs = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.Read, 131072, FileOptions.SequentialScan))
                {
                    fs.Seek(start, SeekOrigin.Begin);
                    byte[] buffer = new byte[262144];
                    long remaining = length;
                    while (remaining > 0)
                    {
                        int want = (int)Math.Min((long)buffer.Length, remaining);
                        int read = fs.Read(buffer, 0, want);
                        if (read <= 0) break;
                        ns.Write(buffer, 0, read);
                        remaining -= read;
                    }
                }
            }
        }
        catch (IOException) { }
        catch (SocketException) { }
        catch (Exception ex) { Log("handle error: " + ex.Message); }
        finally
        {
            try { client.Close(); } catch (Exception) { }
        }
    }
}
