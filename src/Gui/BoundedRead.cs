// A read the UI thread waits on for a fixed time at most (run-6 item 2). A same-user process can hold a file the
// app opens (an oplock it never releases makes the open wait), and an elevated window must not freeze on that.
// The work runs on a pool thread; past the limit the caller carries on as if the read failed. A stuck read keeps
// its thread until the file system lets go, so only one runs at a time: later reads are refused until it ends.
using System;
using System.Threading;

namespace RamOptimiser.Gui
{
    public sealed class BoundedRead
    {
        int busy;

        /// <summary>True while a read is running, including one the caller gave up on.</summary>
        public bool Busy { get { return Volatile.Read(ref busy) != 0; } }

        /// <summary>
        /// Runs work and waits up to limit. True with its value when it finished in time without throwing; false
        /// (and default) when it threw, ran past the limit, or an earlier read is still running (work is not run).
        /// </summary>
        public bool TryRun<T>(Func<T> work, TimeSpan limit, out T result)
        {
            if (work == null) throw new ArgumentNullException("work");
            result = default(T);
            if (Interlocked.CompareExchange(ref busy, 1, 0) != 0) return false;
            var box = new Outcome<T>();
            // Not disposed: after a timeout the worker still sets it, and an undisposed event is only reclaimed later.
            var done = new ManualResetEvent(false);
            ThreadPool.QueueUserWorkItem(delegate
            {
                try { box.Value = work(); box.Ok = true; }
                catch (Exception) { box.Ok = false; }
                finally
                {
                    Volatile.Write(ref busy, 0);
                    done.Set();
                }
            });
            if (!done.WaitOne(limit) || !box.Ok) return false;
            result = box.Value;
            return true;
        }

        sealed class Outcome<T>
        {
            public T Value;
            public bool Ok;
        }
    }
}
