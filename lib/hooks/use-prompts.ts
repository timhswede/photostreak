    import { useQuery } from '@tanstack/react-query'
    import { createClient } from '@/lib/supabase/client'

    export function usePrompts() {
    return useQuery({
        queryKey: ['prompts'],
        queryFn: async () => {
        const supabase = createClient()
        const { data, error } = await supabase
            .from('prompts')
            .select('*')
        if (error) throw error
        return data
        },
    })
    }