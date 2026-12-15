
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip,
    Legend
} from 'chart.js';

import { Doughnut } from 'react-chartjs-2';

ChartJS.register(
    ArcElement,
    Tooltip,
    Legend
);

function Donut({ categories, numbers }) {

    const data = {
        labels: categories,
        datasets: [
            {
                data: numbers,
                backgroundColor: [
                    '#797beb',
                    '#51cf7f',
                    '#f4b13d',
                    '#ed6262',
                    '#6abfce',
                    '#ac7dd8',
                    '#c86998'
                ],
                borderWidth: 0,
                hoverOffset: 6
            }
        ]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    usePointStyle: true,
                    pointStyle: 'circle',
                    padding: 20
                }
            },
            tooltip: {
                enabled: true
            }
        }
    };

    return (
        <div style={{ width: '100%', height: '300px' }}>
            <Doughnut data={data} options={options} />
        </div>
    );
}

export default Donut;
