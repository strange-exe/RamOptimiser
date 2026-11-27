// BoundedRead: a read the UI thread waits on for a fixed time at most, one at a time (run-6 item 2). The work here
// is a fake that blocks on an event the test controls, so every case is bounded and nothing touches the disk.
using System;
using System.Diagnostics;
using System.Threading;
using RamOptimiser.Gui;

namespace RamOptimiser.Tests
{
    public static class BoundedReadTests
    {
        static int failed, passed;

        public static int Passed { get { return passed; } }

        static void Check(string name, bool condition, string detail = null)
        {
            if (condition) { passed++; return; }
            failed++;
            Console.WriteLine("FAIL " + name + (detail == null ? "" : ": " + detail));
        }

        static readonly TimeSpan Short = TimeSpan.FromMilliseconds(150);

        public static int Run()
        {
            var reads = new BoundedRead();
            int value;
            Check("bounded read: quick work returns its value", reads.TryRun(() => 42, TimeSpan.FromSeconds(5), out value) && value == 42, value.ToString());

            using (var gate = new ManualResetEvent(false))
            {
                var clock = Stopwatch.StartNew();
                bool ok = reads.TryRun(() => { gate.WaitOne(TimeSpan.FromSeconds(30)); return 1; }, Short, out value);
                long waited = clock.ElapsedMilliseconds;
                Check("bounded read: stuck work gives up after the limit", !ok && value == 0 && waited >= 100 && waited < 3000, waited + " ms");
                Check("bounded read: busy while the stuck work runs", reads.Busy);

                bool ran = false;
                clock.Restart();
                ok = reads.TryRun(() => { ran = true; return 2; }, TimeSpan.FromSeconds(5), out value);
                Check("bounded read: a second read while one is stuck is refused at once, without running",
                    !ok && !ran && clock.ElapsedMilliseconds < 1000, clock.ElapsedMilliseconds + " ms");

                gate.Set();
                clock.Restart();
                while (reads.Busy && clock.ElapsedMilliseconds < 5000) Thread.Sleep(10);
                Check("bounded read: free again once the stuck work ends", !reads.Busy, clock.ElapsedMilliseconds + " ms");
                Check("bounded read: the next read runs", reads.TryRun(() => 3, TimeSpan.FromSeconds(5), out value) && value == 3, value.ToString());
            }

            Check("bounded read: work that throws reads as a failure", !reads.TryRun<int>(() => { throw new InvalidOperationException("x"); },
                TimeSpan.FromSeconds(5), out value) && value == 0);
            Check("bounded read: free again after a throw", !reads.Busy && reads.TryRun(() => 4, TimeSpan.FromSeconds(5), out value) && value == 4);
            return failed;
        }
    }
}
